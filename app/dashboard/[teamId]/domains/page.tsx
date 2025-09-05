'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Globe, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { useState } from "react";

interface Domain {
  id: string;
  name: string;
  status: 'verified' | 'pending' | 'failed';
  createdAt: string;
  recordType: string;
  recordValue: string;
}

const mockDomains: Domain[] = [
  {
    id: '1',
    name: 'example.com',
    status: 'verified',
    createdAt: '2024-01-15',
    recordType: 'MX',
    recordValue: 'mail.example.com'
  },
  {
    id: '2', 
    name: 'test.org',
    status: 'pending',
    createdAt: '2024-01-20',
    recordType: 'MX',
    recordValue: 'mail.test.org'
  }
];

export default function DomainsPage() {
  const [domains, setDomains] = useState<Domain[]>(mockDomains);
  const [newDomain, setNewDomain] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddDomain = () => {
    if (newDomain.trim()) {
      const domain: Domain = {
        id: Date.now().toString(),
        name: newDomain.trim(),
        status: 'pending',
        createdAt: new Date().toISOString().split('T')[0],
        recordType: 'MX',
        recordValue: `mail.${newDomain.trim()}`
      };
      setDomains([...domains, domain]);
      setNewDomain('');
      setIsAdding(false);
    }
  };

  const getStatusIcon = (status: Domain['status']) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusBadge = (status: Domain['status']) => {
    const variants = {
      verified: 'default',
      pending: 'secondary', 
      failed: 'destructive'
    } as const;
    
    return (
      <Badge variant={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Domain Management</h1>
          <p className="text-muted-foreground">
            Manage your email domains and DNS configurations
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Domain
        </Button>
      </div>

      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle>Add New Domain</CardTitle>
            <CardDescription>
              Enter your domain name to configure email services
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="domain">Domain Name</Label>
              <Input
                id="domain"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAddDomain}>Add Domain</Button>
              <Button variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {domains.map((domain) => (
          <Card key={domain.id}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-semibold">{domain.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      Added on {domain.createdAt}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusIcon(domain.status)}
                  {getStatusBadge(domain.status)}
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <h4 className="text-sm font-medium mb-2">DNS Configuration</h4>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Record Type:</span>
                    <span className="font-mono">{domain.recordType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Record Value:</span>
                    <span className="font-mono">{domain.recordValue}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {domains.length === 0 && !isAdding && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No domains configured</h3>
              <p className="text-muted-foreground mb-4">
                Add your first domain to start managing email services
              </p>
              <Button onClick={() => setIsAdding(true)}>
                Add Domain
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}