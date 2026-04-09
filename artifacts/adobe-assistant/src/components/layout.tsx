import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useListOpenaiConversations, useCreateOpenaiConversation } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { MessageSquarePlus, MessageSquare, History, Sparkles, Video, Image, Play, PenTool, Type } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

interface LayoutProps {
  children: React.ReactNode;
  activeConversationId?: number;
}

const CHIPS = [
  { name: "Premiere Pro", icon: Video, color: "text-[#9999ff]" },
  { name: "Photoshop", icon: Image, color: "text-[#31a8ff]" },
  { name: "After Effects", icon: Play, color: "text-[#d291ff]" },
  { name: "Illustrator", icon: PenTool, color: "text-[#ff9a00]" },
  { name: "Audition", icon: Type, color: "text-[#00e6d2]" },
];

export function Layout({ children, activeConversationId }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const { data: conversations, isLoading } = useListOpenaiConversations();
  const createConversation = useCreateOpenaiConversation();

  const handleNewChat = () => {
    createConversation.mutate(
      { data: { title: "New chat" } },
      {
        onSuccess: (newConv) => {
          setLocation(`/?id=${newConv.id}`);
        },
      }
    );
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      <aside className="w-72 shrink-0 border-r border-border bg-sidebar flex flex-col">
        <div className="p-4 flex items-center gap-2 font-bold text-lg text-primary tracking-tight border-b border-border">
          <Sparkles className="w-5 h-5" />
          Adobe Assistant
        </div>
        
        <div className="p-4">
          <Button 
            className="w-full justify-start gap-2 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 shadow-none"
            onClick={handleNewChat}
            disabled={createConversation.isPending}
          >
            <MessageSquarePlus className="w-4 h-4" />
            New Project Chat
          </Button>
        </div>

        <div className="px-4 pb-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Context Tags
          </div>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <div key={chip.name} className="flex items-center gap-1.5 text-xs bg-secondary/50 text-secondary-foreground px-2 py-1 rounded-md border border-border/50">
                <chip.icon className={`w-3 h-3 ${chip.color}`} />
                {chip.name}
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 py-3 flex items-center justify-between mt-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Recent Chats
          </div>
          <Link href="/conversations" className="text-xs text-primary hover:underline flex items-center gap-1">
            <History className="w-3 h-3" />
            View all
          </Link>
        </div>

        <ScrollArea className="flex-1 px-2">
          {isLoading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-8 w-full bg-secondary" />
              <Skeleton className="h-8 w-full bg-secondary" />
              <Skeleton className="h-8 w-full bg-secondary" />
            </div>
          ) : (
            <div className="space-y-1 p-2 pb-4">
              {conversations?.slice(0, 15).map((conv) => (
                <Link
                  key={conv.id}
                  href={`/?id=${conv.id}`}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
                    activeConversationId === conv.id
                      ? "bg-secondary text-foreground font-medium"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  }`}
                >
                  <MessageSquare className="w-4 h-4 shrink-0 opacity-50" />
                  <span className="truncate">{conv.title || "New chat"}</span>
                </Link>
              ))}
              {conversations?.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  No conversations yet
                </div>
              )}
            </div>
          )}
        </ScrollArea>
      </aside>
      
      <main className="flex-1 flex flex-col min-w-0 bg-background">
        {children}
      </main>
    </div>
  );
}