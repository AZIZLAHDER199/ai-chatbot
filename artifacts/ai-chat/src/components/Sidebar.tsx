import { useState } from "react";
import { useLocation } from "wouter";
import {
  useListConversations,
  useCreateConversation,
  useDeleteConversation,
  useUpdateConversation,
  useGetStats,
  getListConversationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn, formatRelativeTime, truncateText } from "@/lib/utils";
import {
  Plus,
  MessageSquare,
  Trash2,
  Pencil,
  Settings,
  Check,
  X,
  BarChart3,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@workspace/replit-auth-web";

interface SidebarProps {
  activeConversationId?: string;
  defaultModel: string;
  defaultProvider: string;
  onNewChat: () => void;
}

export function Sidebar({ activeConversationId, defaultModel, defaultProvider, onNewChat }: SidebarProps) {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const { data: conversations = [] } = useListConversations();
  const { data: stats } = useGetStats();
  const createConversation = useCreateConversation();
  const deleteConversation = useDeleteConversation();
  const updateConversation = useUpdateConversation();

  const handleNewChat = async () => {
    const result = await createConversation.mutateAsync({
      data: { model: defaultModel, provider: defaultProvider, title: "New Chat" },
    });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    navigate(`/c/${result.id}`);
    onNewChat();
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteConversation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    if (activeConversationId === id) {
      navigate("/");
    }
    toast({ title: "Conversation deleted" });
  };

  const handleStartEdit = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(id);
    setEditTitle(title);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    await updateConversation.mutateAsync({ id, data: { title: editTitle.trim() } });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
  };

  return (
    <aside className="flex flex-col h-full w-64 shrink-0 bg-sidebar border-r border-sidebar-border">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 pt-4 pb-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center shrink-0">
            <MessageSquare className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="text-sm font-semibold text-sidebar-foreground tracking-tight">AzizGPT</span>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pb-3">
        <Button
          onClick={handleNewChat}
          variant="outline"
          className="w-full justify-start gap-2 h-9 text-sm font-medium border-sidebar-border bg-transparent hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground"
          disabled={createConversation.isPending}
        >
          <Plus className="w-4 h-4" />
          New chat
        </Button>
      </div>

      <div className="px-3 pb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Conversations</span>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-0.5 pb-2">
        {conversations.length === 0 && (
          <div className="text-center py-8 px-3">
            <p className="text-xs text-muted-foreground">No conversations yet. Start a new chat above.</p>
          </div>
        )}
        {conversations.map((convo) => (
          <div
            key={convo.id}
            onClick={() => navigate(`/c/${convo.id}`)}
            className={cn(
              "group flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors",
              activeConversationId === convo.id
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50"
            )}
          >
            {editingId === convo.id ? (
              <div className="flex items-center gap-1 flex-1" onClick={(e) => e.stopPropagation()}>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveEdit(convo.id);
                    if (e.key === "Escape") handleCancelEdit();
                  }}
                  className="h-6 text-xs px-1.5 py-0 bg-background"
                  autoFocus
                />
                <button onClick={() => handleSaveEdit(convo.id)} className="text-primary hover:text-primary/80 shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button onClick={handleCancelEdit} className="text-muted-foreground hover:text-foreground shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate leading-none mb-1">
                    {truncateText(convo.title, 35)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {formatRelativeTime(convo.updatedAt)} · {convo.messageCount} msg
                  </p>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={(e) => handleStartEdit(convo.id, convo.title, e)}
                        className="p-1 rounded-md hover:bg-background/50 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right"><p>Rename</p></TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={(e) => handleDelete(convo.id, e)}
                        className="p-1 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right"><p>Delete</p></TooltipContent>
                  </Tooltip>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Stats + Settings Footer */}
      <div className="mt-auto border-t border-sidebar-border px-3 py-3 space-y-1.5">
        {stats && (
          <div className="flex items-center gap-2 px-1 py-0.5">
            <BarChart3 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="text-[10px] text-muted-foreground">
              {stats.totalConversations} chats · {stats.totalMessages} messages
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 h-8 text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => navigate("/settings")}
        >
          <Settings className="w-3.5 h-3.5" />
          Settings
        </Button>
        {user && (
          <div className="flex items-center gap-2 px-1 py-1 rounded-lg">
            {user.profileImageUrl ? (
              <img src={user.profileImageUrl} alt="" className="w-6 h-6 rounded-full shrink-0 object-cover" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-semibold text-primary">
                  {(user.firstName?.[0] ?? user.email?.[0] ?? "?").toUpperCase()}
                </span>
              </div>
            )}
            <span className="text-[10px] text-muted-foreground truncate flex-1 min-w-0">
              {user.firstName ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}` : (user.email ?? "User")}
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={logout}
                  className="p-1 rounded-md hover:bg-sidebar-accent text-muted-foreground hover:text-sidebar-foreground transition-colors shrink-0"
                >
                  <LogOut className="w-3 h-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right"><p>Log out</p></TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </aside>
  );
}
