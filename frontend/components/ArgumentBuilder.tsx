
import React from 'react';
import { useFieldArray, Control, UseFormRegister } from 'react-hook-form';
import { Plus, Trash2, AlertCircle, Layers } from 'lucide-react';
import Button from './ui/Button';

interface ArgumentBuilderProps {
  control: Control<any>;
  register: UseFormRegister<any>;
  errors: any;
}

const ArgumentBuilder: React.FC<ArgumentBuilderProps> = ({ control, register, errors }) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'arguments',
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">API Parameters / Arguments</h3>
            <p className="text-xs text-gray-500 mt-0.5">Define the input parameters your API will accept</p>
          </div>
        </div>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => append({ name: '', type: 'string', description: '', required: true })}
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Parameter
        </Button>
      </div>

      {fields.length === 0 && (
        <div className="p-10 border-2 border-dashed border-gray-300 rounded-xl text-center bg-gray-50/50">
          <Layers className="w-8 h-8 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 text-sm font-medium">No parameters added yet</p>
          <p className="text-gray-500 text-xs mt-1">Click "Add Parameter" to define what inputs your API will accept.</p>
        </div>
      )}

      <div className="space-y-4">
        {fields.map((field, index) => (
          <div key={field.id} className="p-6 bg-gradient-to-br from-white to-gray-50/50 border border-gray-200 rounded-xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-3">
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">Parameter Name</label>
                <input
                  {...register(`arguments.${index}.name` as const, { required: 'Name is required' })}
                  placeholder="e.g. user_id"
                  className={`w-full px-4 py-3 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${
                    errors?.arguments?.[index]?.name ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-white hover:bg-gray-50'
                  }`}
                />
                {errors?.arguments?.[index]?.name && (
                  <p className="mt-2 text-xs text-red-600 flex items-center">
                    <AlertCircle className="w-3 h-3 mr-1" /> {errors.arguments[index].name.message}
                  </p>
                )}
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">Data Type</label>
                <select
                  {...register(`arguments.${index}.type` as const)}
                  className="w-full px-4 py-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white hover:bg-gray-50 transition-all"
                >
                  <option value="string">String (Text)</option>
                  <option value="number">Number (Integer or Decimal)</option>
                  <option value="array">Array</option>
                  <option value="boolean">Boolean (True/False)</option>
                </select>
              </div>

              <div className="lg:col-span-4">
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">Description</label>
                <input
                  {...register(`arguments.${index}.description` as const)}
                  placeholder="Describe what this parameter is used for..."
                  className="w-full px-4 py-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white hover:bg-gray-50 transition-all"
                />
              </div>

              <div className="lg:col-span-2 flex items-end gap-3">
                <label className="flex items-center space-x-3 cursor-pointer flex-1 p-3 bg-blue-50/50 rounded-lg border border-blue-100 hover:border-blue-300 transition-all">
                  <input
                    type="checkbox"
                    {...register(`arguments.${index}.required` as const)}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-gray-700">Required</span>
                </label>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="p-3 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 border border-transparent hover:border-red-200"
                  title="Delete parameter"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ArgumentBuilder;
