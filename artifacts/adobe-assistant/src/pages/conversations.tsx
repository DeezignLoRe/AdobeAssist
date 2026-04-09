import { Layout } from "@/components/layout";
import { useListOpenaiConversations, useDeleteOpenaiConversation, getListOpenaiConversationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Trash2, MessageSquare, History } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function Conversations() {
  const { data: conversations, isLoading } = useListOpenaiConversations();
  const deleteConversation = useDeleteOpenaiConversation();
  const queryClient = useQueryClient();

  const handleDelete = (id: number) => {
    deleteConversation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        }
      }
    );
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
        <header className="h-14 border-b border-border flex items-center px-6 shrink-0 bg-background/95 backdrop-blur z-10">
          <div className="flex items-center gap-2 font-medium">
            <History className="w-4 h-4 text-muted-foreground" />
            Conversation History
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            
            <div className="grid gap-3">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl bg-secondary/50" />
                ))
              ) : conversations?.length === 0 ? (
                <div className="text-center py-12 bg-secondary/20 rounded-xl border border-border border-dashed">
                  <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <h3 className="text-sm font-medium text-foreground mb-1">No conversations</h3>
                  <p className="text-xs text-muted-foreground">Start a new chat to see history here.</p>
                </div>
              ) : (
                conversations?.map((conv) => (
                  <div 
                    key={conv.id} 
                    className="group flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:bg-secondary/30 transition-colors"
                  >
                    <Link href={`/?id=${conv.id}`} className="flex-1 flex items-center gap-4 min-w-0 pr-4">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium text-foreground truncate mb-1">
                          {conv.title || "New chat"}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(conv.createdAt), "MMM d, yyyy • h:mm a")}
                        </p>
                      </div>
                    </Link>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the chat history.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDelete(conv.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))
              )}
            </div>
            
          </div>
        </div>
      </div>
    </Layout>
  );
}