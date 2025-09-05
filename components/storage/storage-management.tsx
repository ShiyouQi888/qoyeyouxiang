'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  HardDrive,
  Database,
  FileText,
  Paperclip,
  TrendingUp,
  TrendingDown,
  Trash2,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
  PieChart,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';

// 存储统计类型
interface StorageStats {
  totalEmails: number;
  totalAttachments: number;
  totalSize: number;
  averageEmailSize: number;
  storageUsageByType: Record<string, number>;
  oldestEmail: Date | null;
  newestEmail: Date | null;
  storageUsagePercentage: {
    emails: number;
    attachments: number;
  };
  averageAttachmentSize: number;
  growthTrend: {
    period: string;
    emailsGrowth: number;
    sizeGrowth: number;
  };
  details?: {
    topFileTypes: Array<{ type: string; percentage: number }>;
    storageDistribution: {
      currentMonth: number;
      lastMonth: number;
      older: number;
    };
    performanceMetrics: {
      averageStorageTime: number;
      averageRetrievalTime: number;
      compressionRatio: number;
    };
  };
}

// 清理结果类型
interface CleanupResult {
  deletedEmails: number;
  freedSpace: number;
  dryRun: boolean;
  message: string;
}

export function StorageManagement() {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedMailbox, setSelectedMailbox] = useState<string>('');
  const [cleanupDialogOpen, setCleanupDialogOpen] = useState(false);
  const [retentionDays, setRetentionDays] = useState(365);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<CleanupResult | null>(null);

  // 加载存储统计
  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        period: selectedPeriod,
        includeDetails: 'true'
      });
      
      if (selectedMailbox) {
        params.append('mailboxId', selectedMailbox);
      }

      const response = await fetch(`/api/storage/stats?${params}`, {
        headers: {
          'x-team-id': 'current-team-id' // 实际应该从上下文获取
        }
      });

      if (!response.ok) {
        throw new Error('获取存储统计失败');
      }

      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      console.error('Load stats error:', error);
      toast.error('加载存储统计失败');
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, selectedMailbox]);

  // 执行清理
  const performCleanup = async (dryRun: boolean = true) => {
    try {
      setCleanupLoading(true);
      const response = await fetch('/api/storage/stats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-team-id': 'current-team-id'
        },
        body: JSON.stringify({
          retentionDays,
          dryRun
        })
      });

      if (!response.ok) {
        throw new Error('清理操作失败');
      }

      const data = await response.json();
      setCleanupResult(data.data);
      
      if (!dryRun) {
        toast.success('清理操作完成');
        setCleanupDialogOpen(false);
        loadStats(); // 重新加载统计
      } else {
        toast.info('预览清理结果已生成');
      }
    } catch (error) {
      console.error('Cleanup error:', error);
      toast.error('清理操作失败');
    } finally {
      setCleanupLoading(false);
    }
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 格式化数字
  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('zh-CN').format(num);
  };

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">加载存储统计中...</span>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
        <p className="text-gray-500">无法加载存储统计信息</p>
        <Button onClick={loadStats} className="mt-4">
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 头部控制 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">存储管理</h2>
          <p className="text-gray-500">管理邮件和附件存储空间</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">今日</SelectItem>
              <SelectItem value="week">本周</SelectItem>
              <SelectItem value="month">本月</SelectItem>
              <SelectItem value="year">本年</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={loadStats} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
        </div>
      </div>

      {/* 概览卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总邮件数</CardTitle>
            <FileText className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(stats.totalEmails)}</div>
            <div className="flex items-center text-xs text-gray-500 mt-1">
              {stats.growthTrend.emailsGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
              )}
              {Math.abs(stats.growthTrend.emailsGrowth)}% 相比上{selectedPeriod === 'day' ? '日' : selectedPeriod === 'week' ? '周' : selectedPeriod === 'month' ? '月' : '年'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总附件数</CardTitle>
            <Paperclip className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(stats.totalAttachments)}</div>
            <div className="text-xs text-gray-500 mt-1">
              平均大小: {formatFileSize(stats.averageAttachmentSize)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总存储空间</CardTitle>
            <HardDrive className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatFileSize(stats.totalSize)}</div>
            <div className="flex items-center text-xs text-gray-500 mt-1">
              {stats.growthTrend.sizeGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
              )}
              {Math.abs(stats.growthTrend.sizeGrowth)}% 存储增长
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">平均邮件大小</CardTitle>
            <Database className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatFileSize(stats.averageEmailSize)}</div>
            <div className="text-xs text-gray-500 mt-1">
              压缩率: {stats.details?.performanceMetrics.compressionRatio}%
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="distribution">分布统计</TabsTrigger>
          <TabsTrigger value="performance">性能指标</TabsTrigger>
          <TabsTrigger value="cleanup">清理管理</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 存储使用分布 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="h-5 w-5 mr-2" />
                  存储使用分布
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">邮件内容</span>
                    <span className="text-sm font-medium">{stats.storageUsagePercentage.emails}%</span>
                  </div>
                  <Progress value={stats.storageUsagePercentage.emails} className="h-2" />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">附件</span>
                    <span className="text-sm font-medium">{stats.storageUsagePercentage.attachments}%</span>
                  </div>
                  <Progress value={stats.storageUsagePercentage.attachments} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {/* 文件类型统计 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2" />
                  热门文件类型
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.details?.topFileTypes.map((fileType, index) => (
                    <div key={fileType.type} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Badge variant="outline" className="mr-2">
                          {index + 1}
                        </Badge>
                        <span className="text-sm">{fileType.type}</span>
                      </div>
                      <span className="text-sm font-medium">{fileType.percentage}%</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 时间分布 */}
          {stats.details && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  存储时间分布
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {formatFileSize(stats.details.storageDistribution.currentMonth)}
                    </div>
                    <div className="text-sm text-gray-600">本月</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {formatFileSize(stats.details.storageDistribution.lastMonth)}
                    </div>
                    <div className="text-sm text-gray-600">上月</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-gray-600">
                      {formatFileSize(stats.details.storageDistribution.older)}
                    </div>
                    <div className="text-sm text-gray-600">更早</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="distribution" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>详细分布统计</CardTitle>
              <CardDescription>
                查看邮件和附件的详细分布情况
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* 文件类型详细统计 */}
                <div>
                  <h4 className="font-medium mb-3">文件类型分布</h4>
                  <div className="space-y-2">
                    {Object.entries(stats.storageUsageByType).map(([type, percentage]) => (
                      <div key={type} className="flex items-center justify-between">
                        <span className="text-sm">{type}</span>
                        <div className="flex items-center space-x-2">
                          <Progress value={percentage} className="w-24 h-2" />
                          <span className="text-sm font-medium w-12">{percentage}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          {stats.details && (
            <Card>
              <CardHeader>
                <CardTitle>性能指标</CardTitle>
                <CardDescription>
                  存储和检索性能统计
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {stats.details.performanceMetrics.averageStorageTime}ms
                    </div>
                    <div className="text-sm text-gray-600">平均存储时间</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {stats.details.performanceMetrics.averageRetrievalTime}ms
                    </div>
                    <div className="text-sm text-gray-600">平均检索时间</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">
                      {stats.details.performanceMetrics.compressionRatio}%
                    </div>
                    <div className="text-sm text-gray-600">压缩率</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="cleanup" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trash2 className="h-5 w-5 mr-2" />
                存储清理
              </CardTitle>
              <CardDescription>
                清理过期邮件和附件以释放存储空间
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">自动清理</h4>
                  <p className="text-sm text-gray-500">定期清理超过保留期限的邮件</p>
                </div>
                <Dialog open={cleanupDialogOpen} onOpenChange={setCleanupDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Settings className="h-4 w-4 mr-2" />
                      配置清理
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>配置存储清理</DialogTitle>
                      <DialogDescription>
                        设置邮件保留期限并预览清理效果
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="retention">保留天数</Label>
                        <Input
                          id="retention"
                          type="number"
                          value={retentionDays}
                          onChange={(e) => setRetentionDays(parseInt(e.target.value) || 365)}
                          min="1"
                          max="3650"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          超过此天数的邮件将被清理
                        </p>
                      </div>
                      
                      {cleanupResult && (
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h4 className="font-medium mb-2">
                            {cleanupResult.dryRun ? '预览结果' : '清理结果'}
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>将删除邮件:</span>
                              <span className="font-medium">{formatNumber(cleanupResult.deletedEmails)} 封</span>
                            </div>
                            <div className="flex justify-between">
                              <span>释放空间:</span>
                              <span className="font-medium">{formatFileSize(cleanupResult.freedSpace)}</span>
                            </div>
                          </div>
                          {cleanupResult.dryRun && (
                            <p className="text-xs text-orange-600 mt-2">
                              {cleanupResult.message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => performCleanup(true)}
                        disabled={cleanupLoading}
                      >
                        {cleanupLoading ? (
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4 mr-2" />
                        )}
                        预览清理
                      </Button>
                      <Button
                        onClick={() => performCleanup(false)}
                        disabled={cleanupLoading || !cleanupResult}
                      >
                        {cleanupLoading ? (
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-2" />
                        )}
                        执行清理
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}