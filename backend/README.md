# AI API Generator Backend

A robust Flask-based backend that generates dynamic APIs using natural language prompts and Google Gemini AI.

## 🚀 Features

- **Natural Language API Generation**: Describe an API in plain English and get a working endpoint
- **Dynamic Execution**: Generated APIs are stored and can be executed on-demand
- **Schema Generation**: Automatically creates parameter schemas for frontend integration
- **Secure Execution**: Restricted Python execution environment for safety
- **RESTful API**: Clean, well-documented endpoints
- **SQLite Database**: Persistent storage of generated APIs

## 📋 Prerequisites

- Python 3.9 or higher
- Google Gemini API key ([Get one here](https://ai.google.dev/))

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd ai-api-generator-backend
```

### 2. Create virtual environment

```bash
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:

```
GEMINI_API_KEY=your_actual_api_key_here
```

### 5. Run the application

```bash
python app.py
```

The server will start on `http://localhost:5000`

## 📡 API Endpoints

### 1. Generate API
**POST** `/api/generate`

Create a new API from a natural language prompt.

**Request:**
```json
{
  "prompt": "Calculate the return on investment (ROI) given initial cost and final value",
  "name": "calculate_roi"
}
```

**Response:**
```json
{
  "status": "created",
  "id": 1,
  "name": "calculate_roi",
  "description": "Calculates ROI percentage",
  "schema": {
    "parameters": [
      {
        "name": "initial_cost",
        "type": "number",
        "description": "Initial investment amount",
        "required": true
      },
      {
        "name": "final_value",
        "type": "number",
        "description": "Final value of investment",
        "required": true
      }
    ]
  }
}
```

### 2. List APIs
**GET** `/api/list`

Get all generated APIs.

**Response:**
```json
{
  "apis": [
    {
      "id": 1,
      "name": "calculate_roi",
      "description": "Calculates ROI percentage",
      "schema": {...},
      "created_at": "2024-01-15T10:30:00"
    }
  ]
}
```

### 3. Run API
**POST** `/api/run/<api_name>`

Execute a generated API.

**Request:**
```json
{
  "args": {
    "initial_cost": 1000,
    "final_value": 1500
  }
}
```

**Response:**
```json
{
  "result": 50.0,
  "message": "ROI is 50%"
}
```

### 4. Get API Details
**GET** `/api/get/<api_name>`

Get detailed information about a specific API including its code.

### 5. Delete API
**DELETE** `/api/delete/<api_name>`

Delete a generated API.

### 6. Health Check
**GET** `/health`

Check server status and configuration.

## 🔒 Security Features

1. **Restricted Execution Scope**: Generated code runs in a sandboxed environment with limited built-in functions
2. **No File System Access**: Executed code cannot access the file system
3. **No Network Access**: Executed code cannot make external network calls
4. **Input Validation**: All inputs are validated before processing
5. **Safe Built-ins Only**: Only safe Python built-in functions are available

## 🧪 Testing Examples

### Example 1: ROI Calculator

```bash
curl -X POST http://localhost:5000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Calculate ROI given initial cost and final value",
    "name": "roi_calculator"
  }'
```

### Example 2: Temperature Converter

```bash
curl -X POST http://localhost:5000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Convert temperature from Celsius to Fahrenheit",
    "name": "temp_converter"
  }'
```

### Run the API

```bash
curl -X POST http://localhost:5000/api/run/temp_converter \
  -H "Content-Type: application/json" \
  -d '{
    "args": {
      "celsius": 25
    }
  }'
```

## 📁 Project Structure

```
ai-api-generator-backend/
├── app.py                 # Main Flask application
├── requirements.txt       # Python dependencies
├── .env.example          # Environment variables template
├── .env                  # Your environment variables (create this)
├── README.md             # This file
└── api_generator.db      # SQLite database (auto-generated)
```

## 🔧 Configuration

### Environment Variables

- `GEMINI_API_KEY`: Your Google Gemini API key (required)
- `FLASK_ENV`: Flask environment (default: development)
- `FLASK_DEBUG`: Enable debug mode (default: True)

### CORS Configuration

By default, CORS is enabled for `http://localhost:3000`. To modify:

```python
CORS(app, origins=["http://localhost:3000", "https://yourdomain.com"])
```

## 🐛 Troubleshooting

### Issue: "GEMINI_API_KEY is not configured"

**Solution**: Ensure your `.env` file exists and contains a valid API key.

### Issue: Database errors

**Solution**: Delete `api_generator.db` and restart the application to recreate the database.

### Issue: Execution errors

**Solution**: Check the generated code in the database. The LLM might have generated invalid code. Try regenerating with a clearer prompt.

## 📝 Development Notes

### Adding More Safe Built-ins

To add more functions to the restricted execution environment, modify the `restricted_globals` dictionary in the `execute_generated_code` function:

```python
restricted_globals = {
    '__builtins__': {
        # Add more safe functions here
        'datetime': datetime,  # Example
    }
}
```

### Using OpenAI Instead of Gemini

Replace the Gemini code with OpenAI:

```python
import openai

openai.api_key = os.getenv("OPENAI_API_KEY")

def generate_api_code(prompt: str, name: str) -> Dict[str, Any]:
    response = openai.ChatCompletion.create(
        model="gpt-4",
        messages=[{"role": "user", "content": system_prompt}]
    )
    # Parse response...
```

## 🚦 Production Deployment

For production deployment:

1. Use a production WSGI server (Gunicorn, uWSGI)
2. Use PostgreSQL instead of SQLite
3. Add authentication/authorization
4. Implement rate limiting
5. Add comprehensive logging
6. Use environment-specific configurations
7. Add monitoring and alerting

### Example with Gunicorn

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## 📄 License

MIT License

## 🤝 Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## 📧 Support

For issues and questions, please open a GitHub issue.