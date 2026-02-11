"""
AI API Generator Backend (Gemini Version) - Enhanced with Arguments & API Tokens
Using MySQL Database
"""
import os
import json
import logging
import secrets
from contextlib import contextmanager
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from functools import wraps
import google.generativeai as genai
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import Error, pooling

# 1. Load Environment Variables
load_dotenv()

# 2. Configure Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 3. Configure Gemini AI
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    logger.error("GEMINI_API_KEY not found in .env file")
else:
    genai.configure(api_key=GEMINI_API_KEY)

# 4. MySQL Configuration
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 3306)),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'api_generator'),
    'charset': 'utf8mb4',
    'collation': 'utf8mb4_unicode_ci'
}

# Create connection pool
try:
    connection_pool = pooling.MySQLConnectionPool(
        pool_name="api_pool",
        pool_size=5,
        pool_reset_session=True,
        **DB_CONFIG
    )
    logger.info("MySQL connection pool created successfully")
except Error as e:
    logger.error(f"Error creating connection pool: {e}")
    connection_pool = None

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://localhost:5173"])

@contextmanager
def get_db_connection():
    """Get database connection from pool"""
    connection = None
    try:
        connection = connection_pool.get_connection()
        cursor = connection.cursor(dictionary=True)
        yield cursor
        connection.commit()
    except Error as e:
        if connection:
            connection.rollback()
        logger.error(f"Database error: {e}")
        raise e
    finally:
        if connection and connection.is_connected():
            cursor.close()
            connection.close()

def init_database():
    """Initialize database and create tables"""
    try:
        # First, create database if it doesn't exist
        temp_config = DB_CONFIG.copy()
        database_name = temp_config.pop('database')
        
        connection = mysql.connector.connect(**temp_config)
        cursor = connection.cursor()
        
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {database_name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        cursor.execute(f"USE {database_name}")
        
        # Create APIs table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS apis (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) UNIQUE NOT NULL,
                description TEXT NOT NULL,
                python_code TEXT NOT NULL,
                schema_json JSON NOT NULL,
                api_token VARCHAR(255) UNIQUE NOT NULL,
                endpoint_url VARCHAR(500) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_used TIMESTAMP NULL,
                usage_count INT DEFAULT 0,
                INDEX idx_name (name),
                INDEX idx_token (api_token)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ''')
        
        # Create API logs table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS api_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                api_name VARCHAR(255) NOT NULL,
                args_json JSON NOT NULL,
                result_json JSON,
                error TEXT,
                execution_time FLOAT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_api_name (api_name),
                INDEX idx_created_at (created_at),
                FOREIGN KEY (api_name) REFERENCES apis(name) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ''')
        
        connection.commit()
        cursor.close()
        connection.close()
        
        logger.info("Database initialized successfully")
    except Error as e:
        logger.error(f"Error initializing database: {e}")
        raise e

def generate_api_token():
    """Generate a secure API token"""
    return f"api_{secrets.token_urlsafe(32)}"

def token_required(f):
    """Decorator to validate API token"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('X-API-Token') or request.args.get('token')
        
        if not token:
            return jsonify({"error": "API token is required"}), 401
        
        with get_db_connection() as cursor:
            cursor.execute('SELECT * FROM apis WHERE api_token = %s', (token,))
            api = cursor.fetchone()
            if not api:
                return jsonify({"error": "Invalid API token"}), 401
        
        return f(*args, **kwargs)
    return decorated_function

def generate_api_code(prompt: str, name: str, arguments: list):
    """
    Generate API code with custom arguments
    arguments: [{"name": "x", "type": "number", "description": "...", "required": true}]
    """
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is missing")

    model = genai.GenerativeModel('models/gemini-2.5-flash')
    
    # Build argument description for AI
    args_description = ""
    if arguments:
        args_description = "\n\nRequired parameters:\n"
        for arg in arguments:
            required_text = "required" if arg.get("required", False) else "optional"
            args_description += f"- {arg['name']} ({arg['type']}, {required_text}): {arg.get('description', '')}\n"
    
    system_prompt = f"""
    You are a Python API generator. Return ONLY raw JSON. No markdown.
    Task: Write a Python function named 'execute(args)' based on this request: "{prompt}".
    {args_description}
    
    Important: You can only use these built-in functions:
    - Basic: abs, len, int, float, str, bool, list, dict, tuple, set
    - Math: min, max, sum, round, pow
    - Iteration: range, enumerate, zip, map, filter
    - Type checking: isinstance, type, callable
    - Other: sorted, reversed, all, any
    
    The function must:
    1. Accept a dictionary 'args' containing the parameters
    2. Validate all required parameters exist
    3. Perform the calculation/logic
    4. Return a dictionary with the result
    
    Format:
    {{
      "python_code": "def execute(args):\\n    # Extract and validate parameters\\n    # Your logic here\\n    return {{'result': value, 'message': 'Success'}}",
      "description": "Short description of what this API does"
    }}
    """
    
    try:
        response = model.generate_content(system_prompt)
        text = response.text.strip()
        
        # Clean up Markdown if Gemini adds it
        if text.startswith("```json"): 
            text = text[7:-3]
        elif text.startswith("```"): 
            text = text[3:-3]
        
        result = json.loads(text)
        
        # Add the schema from user-provided arguments
        result['schema'] = {"parameters": arguments}
        
        return result
    except Exception as e:
        logger.error(f"AI Generation failed: {e}")
        raise ValueError(f"AI Generation failed: {e}")

def execute_generated_code(python_code: str, args: dict):
    """Execute generated API code safely"""
    safe_globals = {
        "__builtins__": {
            "int": int, "float": float, "str": str, "bool": bool,
            "list": list, "dict": dict, "tuple": tuple, "set": set,
            "frozenset": frozenset, "abs": abs, "min": min, "max": max,
            "sum": sum, "round": round, "pow": pow, "divmod": divmod,
            "isinstance": isinstance, "type": type, "callable": callable,
            "hasattr": hasattr, "getattr": getattr, "len": len,
            "range": range, "enumerate": enumerate, "zip": zip,
            "map": map, "filter": filter, "sorted": sorted,
            "reversed": reversed, "all": all, "any": any, "print": print,
        },
        "json": json
    }
    local_scope = {}
    
    try:
        exec(python_code, safe_globals, local_scope)
        if 'execute' not in local_scope:
            raise ValueError("Function 'execute' not found in generated code")
        return local_scope['execute'](args)
    except Exception as e:
        logger.error(f"Execution error: {str(e)}")
        raise ValueError(f"Code execution error: {str(e)}")

# --- ROUTES ---

@app.route('/api/generate', methods=['POST'])
def generate():
    """Generate a new API with custom arguments"""
    data = request.json
    
    # Validate input
    if not data.get('name') or not data.get('prompt'):
        return jsonify({"error": "name and prompt are required"}), 400
    
    arguments = data.get('arguments', [])
    
    try:
        # Generate API code
        result = generate_api_code(data['prompt'], data['name'], arguments)
        
        # Generate token and endpoint
        api_token = generate_api_token()
        endpoint_url = f"http://localhost:5000/api/execute/{data['name']}"
        
        with get_db_connection() as cursor:
            cursor.execute(
                '''INSERT INTO apis 
                   (name, description, python_code, schema_json, api_token, endpoint_url) 
                   VALUES (%s, %s, %s, %s, %s, %s)''',
                (data['name'], result['description'], result['python_code'], 
                 json.dumps(result['schema']), api_token, endpoint_url)
            )
            api_id = cursor.lastrowid
            
            return jsonify({
                "status": "created",
                "id": api_id,
                "name": data['name'],
                "description": result['description'],
                "api_token": api_token,
                "endpoint_url": endpoint_url,
                "documentation": {
                    "method": "POST",
                    "headers": {
                        "Content-Type": "application/json",
                        "X-API-Token": api_token
                    },
                    "body": {
                        "args": {arg['name']: f"<{arg['type']}>" for arg in arguments}
                    },
                    "curl_example": f'''curl -X POST {endpoint_url} \\
  -H "Content-Type: application/json" \\
  -H "X-API-Token: {api_token}" \\
  -d '{{"args": {json.dumps({arg['name']: f'<{arg["type"]}>' for arg in arguments})}}}'
'''
                }
            }), 201
            
    except mysql.connector.IntegrityError:
        return jsonify({"error": "API name already exists"}), 409
    except Exception as e:
        logger.error(f"Generation error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/run/<name>', methods=['POST'])
def run(name):
    """Run API without token (for internal testing)"""
    args = request.json.get('args', {})
    start_time = datetime.now()
    
    with get_db_connection() as cursor:
        cursor.execute('SELECT python_code FROM apis WHERE name = %s', (name,))
        row = cursor.fetchone()
        
        if not row: 
            return jsonify({"error": "API not found"}), 404
        
        try:
            result = execute_generated_code(row['python_code'], args)
            execution_time = (datetime.now() - start_time).total_seconds()
            
            # Log the execution
            cursor.execute(
                '''INSERT INTO api_logs (api_name, args_json, result_json, execution_time)
                   VALUES (%s, %s, %s, %s)''',
                (name, json.dumps(args), json.dumps(result), execution_time)
            )
            
            return jsonify(result)
        except Exception as e:
            execution_time = (datetime.now() - start_time).total_seconds()
            cursor.execute(
                '''INSERT INTO api_logs (api_name, args_json, error, execution_time)
                   VALUES (%s, %s, %s, %s)''',
                (name, json.dumps(args), str(e), execution_time)
            )
            return jsonify({"error": str(e)}), 400

@app.route('/api/execute/<name>', methods=['POST'])
@token_required
def execute_api(name):
    """Execute API with token authentication (for external use)"""
    args = request.json.get('args', {})
    start_time = datetime.now()
    
    with get_db_connection() as cursor:
        cursor.execute('SELECT python_code FROM apis WHERE name = %s', (name,))
        row = cursor.fetchone()
        
        if not row:
            return jsonify({"error": "API not found"}), 404
        
        try:
            result = execute_generated_code(row['python_code'], args)
            execution_time = (datetime.now() - start_time).total_seconds()
            
            # Update usage stats
            cursor.execute(
                '''UPDATE apis 
                   SET usage_count = usage_count + 1, last_used = NOW() 
                   WHERE name = %s''',
                (name,)
            )
            
            # Log the execution
            cursor.execute(
                '''INSERT INTO api_logs (api_name, args_json, result_json, execution_time)
                   VALUES (%s, %s, %s, %s)''',
                (name, json.dumps(args), json.dumps(result), execution_time)
            )
            
            return jsonify(result)
        except Exception as e:
            execution_time = (datetime.now() - start_time).total_seconds()
            cursor.execute(
                '''INSERT INTO api_logs (api_name, args_json, error, execution_time)
                   VALUES (%s, %s, %s, %s)''',
                (name, json.dumps(args), str(e), execution_time)
            )
            return jsonify({"error": str(e)}), 400

@app.route('/api/list', methods=['GET'])
def list_apis():
    """List all APIs with their details"""
    with get_db_connection() as cursor:
        cursor.execute('''
            SELECT id, name, description, schema_json, api_token, endpoint_url, 
                   created_at, last_used, usage_count 
            FROM apis 
            ORDER BY id DESC
        ''')
        rows = cursor.fetchall()
        
        apis = []
        for row in rows:
            api = dict(row)
            api['schema'] = json.loads(api['schema_json'])
            # Convert datetime to string
            if api['created_at']:
                api['created_at'] = api['created_at'].isoformat()
            if api['last_used']:
                api['last_used'] = api['last_used'].isoformat()
            apis.append(api)
        
        return jsonify({"apis": apis})

@app.route('/api/details/<name>', methods=['GET'])
def api_details(name):
    """Get detailed information about a specific API"""
    with get_db_connection() as cursor:
        cursor.execute('''
            SELECT id, name, description, schema_json, api_token, endpoint_url, 
                   python_code, created_at, last_used, usage_count 
            FROM apis 
            WHERE name = %s
        ''', (name,))
        row = cursor.fetchone()
        
        if not row:
            return jsonify({"error": "API not found"}), 404
        
        api = dict(row)
        api['schema'] = json.loads(api['schema_json'])
        
        # Convert datetime to string
        if api['created_at']:
            api['created_at'] = api['created_at'].isoformat()
        if api['last_used']:
            api['last_used'] = api['last_used'].isoformat()
        
        # Get recent logs
        cursor.execute('''
            SELECT args_json, result_json, error, execution_time, created_at
            FROM api_logs
            WHERE api_name = %s
            ORDER BY created_at DESC
            LIMIT 10
        ''', (name,))
        logs = cursor.fetchall()
        
        recent_logs = []
        for log in logs:
            log_dict = dict(log)
            if log_dict['created_at']:
                log_dict['created_at'] = log_dict['created_at'].isoformat()
            recent_logs.append(log_dict)
        
        api['recent_logs'] = recent_logs
        
        return jsonify(api)

@app.route('/api/delete/<name>', methods=['DELETE'])
def delete_api(name):
    """Delete an API"""
    with get_db_connection() as cursor:
        cursor.execute('DELETE FROM apis WHERE name = %s', (name,))
        
        if cursor.rowcount == 0:
            return jsonify({"error": "API not found"}), 404
        
        return jsonify({"status": "deleted", "name": name})

@app.route('/api/regenerate-token/<name>', methods=['POST'])
def regenerate_token(name):
    """Regenerate API token"""
    new_token = generate_api_token()
    
    with get_db_connection() as cursor:
        cursor.execute(
            'UPDATE apis SET api_token = %s WHERE name = %s',
            (new_token, name)
        )
        
        if cursor.rowcount == 0:
            return jsonify({"error": "API not found"}), 404
        
        return jsonify({
            "status": "token_regenerated",
            "name": name,
            "new_token": new_token
        })

@app.route('/api/models', methods=['GET'])
def list_models():
    """List available AI models"""
    try:
        models = []
        for model in genai.list_models():
            if 'generateContent' in model.supported_generation_methods:
                models.append({
                    "name": model.name,
                    "display_name": model.display_name,
                    "description": model.description
                })
        return jsonify({"models": models})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    try:
        with get_db_connection() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    
    return jsonify({
        "status": "healthy",
        "database": db_status,
        "timestamp": datetime.now().isoformat()
    })

if __name__ == '__main__':
    init_database()
    app.run(port=5000, debug=True)