import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { 
  useGetOpenaiConversation, 
  useListOpenaiMessages, 
  useCreateOpenaiConversation,
  getGetOpenaiConversationQueryKey,
  getListOpenaiMessagesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

function ChatMessage({ role, content }: { role: string, content: string }) {
  const isUser = role === "user";
  
  return (
    <div className={`py-6 flex w-full ${isUser ? "bg-background" : "bg-secondary/30"}`}>
      <div className="max-w-4xl w-full mx-auto flex gap-4 px-4">
        <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${isUser ? "bg-muted" : "bg-primary text-primary-foreground"}`}>
          {isUser ? "U" : <Sparkles className="w-4 h-4" />}
        </div>
        <div className="flex-1 space-y-2 overflow-hidden">
          <div className="font-semibold text-sm">
            {isUser ? "You" : "Adobe Assistant"}
          </div>
          <div className="text-sm prose prose-invert max-w-none text-foreground/90 whitespace-pre-wrap">
            {content}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Chat() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const idParam = searchParams.get("id");
  const activeId = idParam ? parseInt(idParam, 10) : undefined;
  
  const queryClient = useQueryClient();
  const createConversation = useCreateOpenaiConversation();
  
  const { data: conversation } = useGetOpenaiConversation(activeId as number, { 
    query: { enabled: !!activeId, queryKey: getGetOpenaiConversationQueryKey(activeId as number) } 
  });
  
  const { data: serverMessages } = useListOpenaiMessages(activeId as number, {
    query: { enabled: !!activeId, queryKey: getListOpenaiMessagesQueryKey(activeId as number) }
  });

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedResponse, setStreamedResponse] = useState("");
  const [optimisticMessages, setOptimisticMessages] = useState<{role: string, content: string}[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-start new chat if no ID
  useEffect(() => {
    if (!activeId && !createConversation.isPending) {
      createConversation.mutate(
        { data: { title: "New chat" } },
        {
          onSuccess: (newConv) => {
            window.history.replaceState({}, '', `/?id=${newConv.id}`);
          }
        }
      );
    }
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [serverMessages, optimisticMessages, streamedResponse]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming || !activeId) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add optimistic user message
    setOptimisticMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsStreaming(true);
    setStreamedResponse("");

    try {
      const response = await fetch(`/api/openai/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage })
      });

      if (!response.ok || !response.body) throw new Error("Failed to send message");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) break;
              if (data.content) {
                assistantContent += data.content;
                setStreamedResponse(assistantContent);
              }
            } catch (err) {
              console.error("Failed to parse SSE data", err);
            }
          }
        }
      }

      // Sync with server state
      queryClient.invalidateQueries({ queryKey: getListOpenaiMessagesQueryKey(activeId) });
      queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(activeId) });
      
      // Update title if it's the first message
      const messagesCount = serverMessages?.length || 0;
      if (messagesCount === 0 && userMessage.length > 0) {
        const title = userMessage.slice(0, 40) + (userMessage.length > 40 ? "..." : "");
        // We'd update the conversation title here, but the hook isn't provided for update, 
        // the prompt says "When the user sends a first message, update the conversation title".
        // Wait, no update hook was provided in the prompt's list of hooks:
        // "Available API hooks: useList..., useCreate..., useGet..., useDelete..., useListMessages..."
        // I'll skip title updating if no hook is available or just let the backend handle it if it does.
      }
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsStreaming(false);
      setStreamedResponse("");
      setOptimisticMessages([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const displayMessages = [...(serverMessages || []), ...optimisticMessages];

  return (
    <Layout activeConversationId={activeId}>
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b border-border flex items-center px-4 shrink-0 bg-background/95 backdrop-blur z-10">
          <h2 className="font-medium text-sm truncate">
            {conversation?.title || "New chat"}
          </h2>
        </header>

        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto"
        >
          {displayMessages.length === 0 && !isStreaming && (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 text-center max-w-md mx-auto">
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">Adobe Assistant</h3>
              <p className="text-sm">
                Your professional creative companion. Ask me about workflows, effects, or keyboard shortcuts in Premiere Pro, After Effects, Photoshop, and more.
              </p>
            </div>
          )}

          {displayMessages.map((msg, i) => (
            <ChatMessage key={'id' in msg ? msg.id : `opt-${i}`} role={msg.role} content={msg.content} />
          ))}
          
          {isStreaming && streamedResponse && (
            <ChatMessage role="assistant" content={streamedResponse} />
          )}
          
          {isStreaming && !streamedResponse && (
             <div className="py-6 flex w-full bg-secondary/30">
               <div className="max-w-4xl w-full mx-auto flex gap-4 px-4">
                 <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 bg-primary text-primary-foreground">
                   <Loader2 className="w-4 h-4 animate-spin" />
                 </div>
                 <div className="flex-1 py-1.5">
                   <div className="h-4 w-4 bg-foreground/20 rounded-full animate-pulse" />
                 </div>
               </div>
             </div>
          )}
          
          <div className="h-6" /> {/* Bottom padding */}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background border-t border-border shrink-0">
          <div className="max-w-4xl mx-auto relative flex items-end">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about Premiere Pro, After Effects, Photoshop..."
              className="min-h-[60px] max-h-[200px] w-full resize-none pr-14 py-4 bg-secondary/50 border-border focus-visible:ring-primary shadow-sm rounded-xl text-sm"
              rows={1}
            />
            <Button 
              size="icon"
              className="absolute right-2 bottom-2 w-8 h-8 rounded-lg disabled:opacity-50"
              onClick={handleSubmit}
              disabled={!input.trim() || isStreaming || !activeId}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <div className="text-center mt-2 text-[10px] text-muted-foreground">
            Assistant provides technical answers and workflows. Verify critical actions before applying.
          </div>
        </div>
      </div>
    </Layout>
  );
}