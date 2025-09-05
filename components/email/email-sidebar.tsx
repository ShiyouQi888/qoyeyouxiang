'use client';

// 邮件侧边栏组件
import React, { useState } from 'react';
import { 
  Inbox, 
  Send, 
  FileText, 
  Trash2, 
  Archive, 
  Star,
  Plus,
  Settings,
  Search,
  Filter,
  Tag,
  Folder,
  ChevronDown,
  ChevronRight,
  Mail,
  AlertCircle,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { EmailFolder } from '@/lib/types/email';

export interface EmailSidebarProps {
  currentFolder: EmailFolder;
  onFolderChange: (folder: EmailFolder) => void;
  onCompose: () => void;
  folderCounts?: Record<string, number>;
  customFolders?: Array<{
    id: string;
    name: string;
    count: number;
    icon?: React.ReactNode;
  }>;
  labels?: Array<{
    id: string;
    name: string;
    color: string;
    count: number;
  }>;
  onSearch?: (query: string) => void;
  onSettings?: () => void;
  className?: string;
}

const defaultFolders = [
  {
    id: 'INBOX' as EmailFolder,
    name: '收件箱',
    icon: <Inbox className="h-4 w-4" />,
    countKey: 'INBOX'
  },
  {
    id: 'SENT' as EmailFolder,
    name: '已发送',
    icon: <Send className="h-4 w-4" />,
    countKey: 'SENT'
  },
  {
    id: 'DRAFTS' as EmailFolder,
    name: '草稿',
    icon: <FileText className="h-4 w-4" />,
    countKey: 'DRAFTS'
  },
  {
    id: 'STARRED' as EmailFolder,
    name: '已星标',
    icon: <Star className="h-4 w-4" />,
    countKey: 'STARRED'
  },
  {
    id: 'ARCHIVE' as EmailFolder,
    name: '归档',
    icon: <Archive className="h-4 w-4" />,
    countKey: 'ARCHIVE'
  },
  {
    id: 'SPAM' as EmailFolder,
    name: '垃圾邮件',
    icon: <AlertCircle className="h-4 w-4" />,
    countKey: 'SPAM'
  },
  {
    id: 'TRASH' as EmailFolder,
    name: '回收站',
    icon: <Trash2 className="h-4 w-4" />,
    countKey: 'TRASH'
  }
];

export function EmailSidebar({
  currentFolder,
  onFolderChange,
  onCompose,
  folderCounts = {},
  customFolders = [],
  labels = [],
  onSearch,
  onSettings,
  className
}: EmailSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCustomFoldersOpen, setIsCustomFoldersOpen] = useState(true);
  const [isLabelsOpen, setIsLabelsOpen] = useState(true);

  // 处理搜索
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch && searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  // 获取文件夹计数
  const getFolderCount = (countKey: string) => {
    return folderCounts[countKey] || 0;
  };

  return (
    <div className={cn("flex flex-col h-full bg-background border-r", className)}>
      {/* 撰写邮件按钮 */}
      <div className="p-4">
        <Button 
          onClick={onCompose}
          className="w-full justify-start"
          size="lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          撰写邮件
        </Button>
      </div>

      {/* 搜索框 */}
      {onSearch && (
        <div className="px-4 pb-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索邮件..."
              className="pl-9"
            />
          </form>
        </div>
      )}

      <Separator />

      {/* 主要文件夹 */}
      <div className="flex-1 overflow-auto">
        <div className="p-2">
          <div className="space-y-1">
            {defaultFolders.map((folder) => {
              const count = getFolderCount(folder.countKey);
              const isActive = currentFolder === folder.id;
              
              return (
                <Button
                  key={folder.id}
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start h-9",
                    isActive && "bg-secondary"
                  )}
                  onClick={() => onFolderChange(folder.id)}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      {folder.icon}
                      <span className="text-sm">{folder.name}</span>
                    </div>
                    {count > 0 && (
                      <Badge 
                        variant={isActive ? "default" : "secondary"} 
                        className="text-xs h-5 px-1.5"
                      >
                        {count > 999 ? '999+' : count}
                      </Badge>
                    )}
                  </div>
                </Button>
              );
            })}
          </div>

          {/* 自定义文件夹 */}
          {customFolders.length > 0 && (
            <>
              <Separator className="my-4" />
              <Collapsible 
                open={isCustomFoldersOpen} 
                onOpenChange={setIsCustomFoldersOpen}
              >
                <CollapsibleTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start h-8 text-xs font-medium text-muted-foreground"
                  >
                    {isCustomFoldersOpen ? (
                      <ChevronDown className="h-3 w-3 mr-1" />
                    ) : (
                      <ChevronRight className="h-3 w-3 mr-1" />
                    )}
                    <Folder className="h-3 w-3 mr-1" />
                    自定义文件夹
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 mt-1">
                  {customFolders.map((folder) => {
                    const isActive = currentFolder === folder.id;
                    
                    return (
                      <Button
                        key={folder.id}
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn(
                          "w-full justify-start h-8 pl-6",
                          isActive && "bg-secondary"
                        )}
                        onClick={() => onFolderChange(folder.id as EmailFolder)}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-2">
                            {folder.icon || <Folder className="h-3 w-3" />}
                            <span className="text-sm">{folder.name}</span>
                          </div>
                          {folder.count > 0 && (
                            <Badge 
                              variant={isActive ? "default" : "secondary"} 
                              className="text-xs h-4 px-1"
                            >
                              {folder.count > 999 ? '999+' : folder.count}
                            </Badge>
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </CollapsibleContent>
              </Collapsible>
            </>
          )}

          {/* 标签 */}
          {labels.length > 0 && (
            <>
              <Separator className="my-4" />
              <Collapsible 
                open={isLabelsOpen} 
                onOpenChange={setIsLabelsOpen}
              >
                <CollapsibleTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start h-8 text-xs font-medium text-muted-foreground"
                  >
                    {isLabelsOpen ? (
                      <ChevronDown className="h-3 w-3 mr-1" />
                    ) : (
                      <ChevronRight className="h-3 w-3 mr-1" />
                    )}
                    <Tag className="h-3 w-3 mr-1" />
                    标签
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 mt-1">
                  {labels.map((label) => (
                    <Button
                      key={label.id}
                      variant="ghost"
                      className="w-full justify-start h-8 pl-6"
                      onClick={() => {
                        // 这里可以添加按标签筛选的逻辑
                        console.log('Filter by label:', label.id);
                      }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: label.color }}
                          />
                          <span className="text-sm">{label.name}</span>
                        </div>
                        {label.count > 0 && (
                          <Badge variant="secondary" className="text-xs h-4 px-1">
                            {label.count > 999 ? '999+' : label.count}
                          </Badge>
                        )}
                      </div>
                    </Button>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            </>
          )}
        </div>
      </div>

      {/* 底部统计信息 */}
      <div className="p-4 border-t">
        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Mail className="h-3 w-3" />
              总邮件数
            </span>
            <span className="font-medium">
              {Object.values(folderCounts).reduce((sum, count) => sum + count, 0)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              未读邮件
            </span>
            <span className="font-medium text-blue-600">
              {getFolderCount('UNREAD')}
            </span>
          </div>
        </div>
        
        {onSettings && (
          <>
            <Separator className="my-3" />
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start h-8"
              onClick={onSettings}
            >
              <Settings className="h-3 w-3 mr-2" />
              邮箱设置
            </Button>
          </>
        )}
      </div>
    </div>
  );
}