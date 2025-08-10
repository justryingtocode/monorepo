import React from 'react';
import { Download, FileText, Calendar, Filter } from 'lucide-react';

export const Reports: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-600">Generate and download reports</p>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-8 h-8 text-blue-500" />
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">PDF</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">User Report</h3>
          <p className="text-gray-600 text-sm mb-4">
            Comprehensive report of all users with their activity and statistics
          </p>
          <button className="btn btn-primary w-full">
            <Download className="w-4 h-4 mr-2" />
            Generate Report
          </button>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-8 h-8 text-green-500" />
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Excel</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Revenue Report</h3>
          <p className="text-gray-600 text-sm mb-4">
            Detailed financial report with revenue breakdown and trends
          </p>
          <button className="btn btn-primary w-full">
            <Download className="w-4 h-4 mr-2" />
            Generate Report
          </button>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-8 h-8 text-purple-500" />
            <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">CSV</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics Report</h3>
          <p className="text-gray-600 text-sm mb-4">
            Performance metrics and analytics data for business insights
          </p>
          <button className="btn btn-primary w-full">
            <Download className="w-4 h-4 mr-2" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Report Filters */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range
            </label>
            <select className="input">
              <option>Last 7 days</option>
              <option>Last 30 days</option>
              <option>Last 90 days</option>
              <option>Custom range</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type
            </label>
            <select className="input">
              <option>All Reports</option>
              <option>User Reports</option>
              <option>Financial Reports</option>
              <option>Analytics Reports</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Format
            </label>
            <select className="input">
              <option>PDF</option>
              <option>Excel</option>
              <option>CSV</option>
            </select>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Reports</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Report Name</th>
                <th className="table-header-cell">Type</th>
                <th className="table-header-cell">Generated</th>
                <th className="table-header-cell">Status</th>
                <th className="table-header-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {[
                { name: 'User Report Dec 2023', type: 'PDF', generated: '2023-12-01', status: 'Completed' },
                { name: 'Revenue Report Nov 2023', type: 'Excel', generated: '2023-11-30', status: 'Completed' },
                { name: 'Analytics Report Q4', type: 'CSV', generated: '2023-11-29', status: 'Processing' },
              ].map((report, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="table-cell font-medium">{report.name}</td>
                  <td className="table-cell">{report.type}</td>
                  <td className="table-cell">{report.generated}</td>
                  <td className="table-cell">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        report.status === 'Completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {report.status}
                    </span>
                  </td>
                  <td className="table-cell">
                    <button className="btn btn-secondary btn-sm">
                      <Download className="w-4 h-4 mr-1" />
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
