'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Database, HardDrive, Archive, Trash2, Download, Upload } from "lucide-react";
import { useState } from "react";

interface StorageStats {
  totalStorage: number;
  usedStorage: number;
  emailCount: number;
  attachmentSize: number;
  lastBackup: string;
}

interface EmailStorage {
  id: string;
  mailbox: string;
  emailCount: number;
  storageUsed: number;
  lastActivity: string;
  status: 'active' | 'archived' | 'cleanup';
}

const mockStats: StorageStats = {
  totalStorage: 10240, // MB
  usedStorage: 3456, // MB
  emailCount: 15420,
  attachmentSize: 1234, // MB
  lastBackup: '2024-01-20 14:30:00'
};

const mockStorageData: EmailStorage[] = [
  {
    id: '1',
    mailbox: 'admin@example.com',
    emailCount: 5420,
    storageUsed: 1234,
    lastActivity: '2024-01-20',
    status: 'active'
  },
  {
    id: '2',
    mailbox: 'support@example.com', 
    emailCount: 8900,
    storageUsed: 1890,
    lastActivity: '2024-01-19',
    status: 'active'
  },
  {
    id: '3',
    mailbox: 'old@example.com',
    emailCount: 1100,
    storageUsed: 332,
    lastActivity: '2023-12-15',
    status: 'archived'
  }
];

export default function StoragePage() {
  const [storageData, setStorageData] = useState<EmailStorage[]>(mockStorageData);
  const [stats] = useState<StorageStats>(mockStats);

  const formatSize = (sizeInMB: number) => {
    if (sizeInMB >= 1024) {
      return `${(sizeInMB / 1024).toFixed(1)} GB`;
    }
    return `${sizeInMB} MB`;
  };

  const getUsagePercentage = () => {
    return (stats.usedStorage / stats.totalStorage) * 100;
  };

  const getStatusBadge = (status: EmailStorage['status']) => {
    const variants = {
      active: 'default',
      archived: 'secondary',
      cleanup: 'destructive'
    } as const;
    
    return (
      <Badge variant={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleArchive = (id: string) => {
    setStorageData(prev => 
      prev.map(item => 
        item.id === id ? { ...item, status: 'archived' as const } : item
      )
    );
  };

  const handleCleanup = (id: string) => {
    setStorageData(prev => 
      prev.map(item => 
        item.id === id ? { ...item, status: 'cleanup' as const } : item
      )
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Email Storage Management</h1>
        <p className="text-muted-foreground">
          Monitor and manage your email storage usage and backups
        </p>
      </div>

      {/* Storage Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Storage</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatSize(stats.totalStorage)}</div>
            <p className="text-xs text-muted-foreground">
              {formatSize(stats.usedStorage)} used
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Email Count</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.emailCount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Total emails stored
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attachments</CardTitle>
            <Archive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatSize(stats.attachmentSize)}</div>
            <p className="text-xs text-muted-foreground">
              Attachment storage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Backup</CardTitle>
            <Upload className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Today</div>
            <p className="text-xs text-muted-foreground">
              {stats.lastBackup}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Storage Usage */}
      <Card>
        <CardHeader>
          <CardTitle>Storage Usage</CardTitle>
          <CardDescription>
            Current storage utilization across all mailboxes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Used: {formatSize(stats.usedStorage)}</span>
              <span>Available: {formatSize(stats.totalStorage - stats.usedStorage)}</span>
            </div>
            <Progress value={getUsagePercentage()} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {getUsagePercentage().toFixed(1)}% of total storage used
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Mailbox Storage Details */}
      <Card>
        <CardHeader>
          <CardTitle>Mailbox Storage Details</CardTitle>
          <CardDescription>
            Storage usage breakdown by individual mailboxes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {storageData.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <Database className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h4 className="font-semibold">{item.mailbox}</h4>
                    <p className="text-sm text-muted-foreground">
                      {item.emailCount.toLocaleString()} emails • {formatSize(item.storageUsed)} • Last activity: {item.lastActivity}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(item.status)}
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleArchive(item.id)}
                      disabled={item.status === 'archived'}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCleanup(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Storage Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Storage Management Actions</CardTitle>
          <CardDescription>
            Perform bulk operations on your email storage
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Create Backup
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Archive className="h-4 w-4" />
              Archive Old Emails
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Cleanup Storage
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}