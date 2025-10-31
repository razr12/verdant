import React, { useState } from 'react';
import { Button } from './ui/Button';

const PolicyForm = ({ onSubmit, onCancel, loading = false, initialValues }) => {
  const [form, setForm] = useState(initialValues || {
    name: '',
    description: '',
    riskType: 'drought',
    region: '',
    cropType: 'maize',
    trigger: '',
    dataSource: 'IoT sensors',
    premium: '',
    payout: '',
    duration: '6 months',
    autoPayout: false,
    maxPolicies: ''
  });

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit && onSubmit(form);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Create Policy</h1>
          <p className="text-gray-500">Define the details for your new insurance policy</p>
        </div>

        {/* Basic Information */}
        <div className="border border-gray-200 bg-white p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Policy Name</label>
              <input
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.name}
                onChange={e => update('name', e.target.value)}
                placeholder="e.g. Drought Protection Plan"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
              <input
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.region}
                onChange={e => update('region', e.target.value)}
                placeholder="e.g. Iowa"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                className="w-full p-3 border border-gray-300 outline-none min-h-[120px]"
                value={form.description}
                onChange={e => update('description', e.target.value)}
                placeholder="Brief description of the policy..."
              />
            </div>
          </div>
        </div>

        {/* Coverage & Conditions */}
        <div className="border border-gray-200 bg-white p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Coverage & Conditions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Risk Type</label>
              <select
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.riskType}
                onChange={e => update('riskType', e.target.value)}
              >
                <option value="drought">Drought</option>
                <option value="flood">Flood</option>
                <option value="pests">Pests</option>
                <option value="multi-risk">Multi-risk</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Crop Type</label>
              <select
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.cropType}
                onChange={e => update('cropType', e.target.value)}
              >
                <option value="maize">Maize</option>
                <option value="rice">Rice</option>
                <option value="wheat">Wheat</option>
                <option value="soy">Soy</option>
                <option value="barley">Barley</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Duration</label>
              <select
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.duration}
                onChange={e => update('duration', e.target.value)}
              >
                <option>3 months</option>
                <option>6 months</option>
                <option>12 months</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">Trigger Condition</label>
              <input
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.trigger}
                onChange={e => update('trigger', e.target.value)}
                placeholder="e.g. <200mm rainfall"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Data Source</label>
              <select
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.dataSource}
                onChange={e => update('dataSource', e.target.value)}
              >
                <option>IoT sensors</option>
                <option>Weather API</option>
                <option>Satellite data</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Premium (USD)</label>
              <input
                type="number"
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.premium}
                onChange={e => update('premium', e.target.value)}
                placeholder="e.g. 250"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Payout (USD)</label>
              <input
                type="number"
                className="w-full p-3 border border-gray-300 outline-none"
                value={form.payout}
                onChange={e => update('payout', e.target.value)}
                placeholder="e.g. 5000"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          {/* Auto Payout Toggle */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">Auto Payout</label>
                <p className="text-sm text-gray-500 mt-1">Automatically trigger payouts when conditions are met</p>
              </div>
              <button
                type="button"
                onClick={() => update('autoPayout', !form.autoPayout)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  form.autoPayout ? 'bg-green-500' : 'bg-gray-300'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  form.autoPayout ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>

          {/* Max Policies */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Max Number of Policies</label>
            <input
              type="number"
              className="w-full p-3 border border-gray-300 outline-none"
              value={form.maxPolicies}
              onChange={e => update('maxPolicies', e.target.value)}
              placeholder="e.g. 1000"
              min="0"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="border-gray-300 text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create Policy'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default PolicyForm;



