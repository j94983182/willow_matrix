"use client";

import React, { useState } from 'react';
import { alertsData, AlertCategory, Alert } from '@/lib/mock-alerts-data';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Search,
  Filter,
  MoreHorizontal,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';

export default function AlertsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const filteredAlerts = alertsData.filter(alert => {
    const matchesSearch =
      alert.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.accountNumber.includes(searchTerm) ||
      alert.advisorName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || alert.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'High': return 'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800';
      case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
      default: return 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
    }
  };

  const getCategoryIcon = (category: AlertCategory) => {
    switch (category) {
      case AlertCategory.SEC_VIOLATION:
      case AlertCategory.TRADE_VIOLATION:
      case AlertCategory.SUITABILITY_MISMATCH:
      case AlertCategory.CONCENTRATION_RISK:
        return <AlertTriangle className="h-4 w-4" />;
      case AlertCategory.MARGIN_ERROR:
      case AlertCategory.CLOSE_TO_MARGIN:
      case AlertCategory.LOW_CASH:
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50/50 dark:bg-background">
      {/* Header */}
      <div className="px-6 py-4 bg-white dark:bg-background border-b border-gray-200 dark:border-border">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
              Compliance Alerts
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Monitoring {filteredAlerts.length} active flags requiring attention
            </p>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm font-medium">
              <AlertTriangle className="h-4 w-4" />
              <span>{alertsData.filter(a => a.severity === 'Critical').length} Critical</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg text-orange-700 dark:text-orange-400 text-sm font-medium">
              <AlertCircle className="h-4 w-4" />
              <span>{alertsData.filter(a => a.severity === 'High').length} High Priority</span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by account or advisor..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-card border border-gray-200 dark:border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-gray-900 dark:text-gray-100"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              className="px-3 py-2 bg-white dark:bg-card border border-gray-200 dark:border-border rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {Object.values(AlertCategory).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <button className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 bg-white dark:bg-card border border-gray-200 dark:border-border rounded-lg transition-colors">
              <Filter className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-200 dark:border-border overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-card border-b border-gray-200 dark:border-border">
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Severity</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Account Details</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Description</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Detected</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-border">
              {filteredAlerts.map((alert) => (
                <tr key={alert.id} className="group hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getSeverityColor(alert.severity)}`}>
                      {getCategoryIcon(alert.category)}
                      {alert.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-200 block">{alert.category}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">ID: {alert.id.slice(0, 8)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-200">{alert.accountName}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">{alert.accountNumber}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Adv: {alert.advisorName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-600 dark:text-gray-300 max-w-md line-clamp-2">{alert.description}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <Clock className="h-3.5 w-3.5" />
                      {format(new Date(alert.timestamp), 'MMM d, h:mm a')}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredAlerts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-gray-100 dark:bg-white/5 p-4 rounded-full mb-3">
                <CheckCircle2 className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-200">No alerts found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mx-auto mt-1">
                There are no active alerts matching your current filters. Great job!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
