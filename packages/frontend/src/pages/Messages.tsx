import React, { useState } from 'react';
import { Mail, Search, Send, Archive, Trash2, Star } from 'lucide-react';

const mockMessages = [
  {
    id: '1',
    from: 'john@example.com',
    subject: 'Welcome to our platform',
    preview: 'Thank you for joining our platform. We\'re excited to have you on board!',
    date: '2023-12-01',
    read: false,
    starred: true,
  },
  {
    id: '2',
    from: 'support@example.com',
    subject: 'Your account has been verified',
    preview: 'Your account verification is complete. You can now access all features.',
    date: '2023-12-02',
    read: true,
    starred: false,
  },
  {
    id: '3',
    from: 'admin@example.com',
    subject: 'Monthly report available',
    preview: 'Your monthly performance report is now available for download.',
    date: '2023-12-03',
    read: true,
    starred: false,
  },
];

export const Messages: React.FC = () => {
  const [selectedMessage, setSelectedMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredMessages = mockMessages.filter(message =>
    message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.from.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <p className="text-gray-600">Manage your inbox and communications</p>
      </div>

      {/* Search and Actions */}
      <div className="card p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="flex space-x-2">
            <button className="btn btn-primary">
              <Send className="w-4 h-4 mr-2" />
              Compose
            </button>
            <button className="btn btn-secondary">
              <Archive className="w-4 h-4 mr-2" />
              Archive
            </button>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="card">
        <div className="overflow-hidden">
          {filteredMessages.map((message) => (
            <div
              key={message.id}
              className={`border-b border-gray-200 last:border-b-0 cursor-pointer transition-colors ${
                selectedMessage === message.id ? 'bg-blue-50' : 'hover:bg-gray-50'
              } ${!message.read ? 'bg-blue-50' : ''}`}
              onClick={() => setSelectedMessage(message.id)}
            >
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <button className="text-gray-400 hover:text-yellow-500">
                        <Star className={`w-4 h-4 ${message.starred ? 'text-yellow-500 fill-current' : ''}`} />
                      </button>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-sm font-medium ${!message.read ? 'text-gray-900' : 'text-gray-600'}`}>
                          {message.from}
                        </p>
                        <p className="text-xs text-gray-500">{message.date}</p>
                      </div>
                      <p className={`text-sm ${!message.read ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                        {message.subject}
                      </p>
                      <p className="text-sm text-gray-500 truncate">{message.preview}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button className="p-1 text-gray-400 hover:text-gray-600">
                      <Archive className="w-4 h-4" />
                    </button>
                    <button className="p-1 text-gray-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Message Detail (if selected) */}
      {selectedMessage && (
        <div className="card p-6">
          <div className="border-b border-gray-200 pb-4 mb-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {mockMessages.find(m => m.id === selectedMessage)?.subject}
              </h3>
              <div className="flex items-center space-x-2">
                <button className="btn btn-secondary btn-sm">
                  <Archive className="w-4 h-4 mr-1" />
                  Archive
                </button>
                <button className="btn btn-danger btn-sm">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </button>
              </div>
            </div>
            <div className="mt-2 text-sm text-gray-600">
              <p>From: {mockMessages.find(m => m.id === selectedMessage)?.from}</p>
              <p>Date: {mockMessages.find(m => m.id === selectedMessage)?.date}</p>
            </div>
          </div>
          <div className="prose max-w-none">
            <p>
              {mockMessages.find(m => m.id === selectedMessage)?.preview}
            </p>
            <p className="mt-4">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
            </p>
            <p className="mt-4">
              Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
