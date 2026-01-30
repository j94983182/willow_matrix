'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import { Bold, Italic, List, ListOrdered, Paperclip, Mic, SendHorizontal, Link as LinkIcon, Highlighter, Camera, ImagePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, forwardRef, useImperativeHandle, useState, useCallback, useRef } from 'react';
import { useSettings } from '@/contexts/settings-context';
import { useToast } from '@/hooks/use-toast';
interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onAttach?: () => void;
  onSend?: () => void;
  onToggleRecording?: () => void;
  onImage?: () => void;
  onScreenshot?: () => void;
  isRecording?: boolean;
  canSend?: boolean;
  interimText?: string;
}

export interface RichTextEditorRef {
  focus: () => void;
  getHTML: () => string;
  getText: () => string;
  clear: () => void;
}

export const RichTextEditor = forwardRef<RichTextEditorRef, RichTextEditorProps>(({
  value,
  onChange,
  placeholder = "Type a message...",
  disabled = false,
  className,
  onAttach,
  onSend,
  onToggleRecording,
  onImage,
  onScreenshot,
  isRecording = false,
  canSend = false,
  interimText = '',
}, ref) => {
  // Track active formatting states
  const [isBoldActive, setIsBoldActive] = useState(false);
  const [isItalicActive, setIsItalicActive] = useState(false);
  const [isBulletListActive, setIsBulletListActive] = useState(false);
  const [isOrderedListActive, setIsOrderedListActive] = useState(false);
  const [isHighlightActive, setIsHighlightActive] = useState(false);
  const [isLinkActive, setIsLinkActive] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);

  const updateActiveStates = useCallback((editor: any) => {
    if (editor) {
      setIsBoldActive(editor.isActive('bold'));
      setIsItalicActive(editor.isActive('italic'));
      setIsBulletListActive(editor.isActive('bulletList'));
      setIsOrderedListActive(editor.isActive('orderedList'));
      setIsHighlightActive(editor.isActive('highlight'));
      setIsLinkActive(editor.isActive('link'));
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        bulletList: {
          HTMLAttributes: {
            class: 'list-disc pl-4 space-y-1',
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: 'list-decimal pl-4 space-y-1',
          },
        },
        bold: {
          HTMLAttributes: {
            class: 'font-bold',
          },
        },
        italic: {
          HTMLAttributes: {
            class: 'italic',
          },
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: 'is-editor-empty',
      }),
      Highlight.configure({
        HTMLAttributes: {
          class: 'bg-yellow-200 text-yellow-900 dark:bg-yellow-500/30 dark:text-yellow-200 px-0.5 rounded',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline cursor-pointer hover:text-blue-600',
        },
      }),
    ],
    content: value,
    editable: !disabled,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
      updateActiveStates(editor);
    },
    onSelectionUpdate: ({ editor }) => {
      updateActiveStates(editor);
    },
    onTransaction: ({ editor }) => {
      updateActiveStates(editor);
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[100px] max-h-[250px] overflow-y-auto px-4 py-3 pb-10',
          '[&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4',
          '[&_li]:my-0.5',
          disabled && 'cursor-not-allowed opacity-50'
        ),
      },
      handleKeyDown: (_view, event) => {
        if (event.key === 'Enter' && !event.shiftKey && onSend) {
          event.preventDefault();
          onSend();
          return true;
        }
        return false;
      },
    },
  });

  const addLink = () => {
    if (!editor || !linkUrl) return;

    // Add https:// if no protocol specified
    let url = linkUrl;
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    const displayText = linkText.trim() || url;

    // Insert the link with custom text
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'text',
        text: displayText,
        marks: [{ type: 'link', attrs: { href: url } }],
      })
      .run();

    setLinkUrl('');
    setLinkText('');
    setShowLinkInput(false);
    setTimeout(() => updateActiveStates(editor), 0);
  };

  const removeLink = () => {
    if (!editor) return;
    editor.chain().focus().unsetLink().run();
    setTimeout(() => updateActiveStates(editor), 0);
  };

  useImperativeHandle(ref, () => ({
    focus: () => editor?.commands.focus(),
    getHTML: () => editor?.getHTML() || '',
    getText: () => editor?.getText() || '',
    clear: () => editor?.commands.clearContent(),
  }));

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

  // Local clipboard handlers for this editor
  const editorRef = useRef<HTMLDivElement>(null);
  const { showClipboardNotifications } = useSettings();
  const { toast } = useToast();

  useEffect(() => {
    const editorElement = editorRef.current;
    if (!editorElement) return;

    // Auto-copy on mouseup
    const handleMouseUp = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();

      if (text && text.length > 0) {
        navigator.clipboard.writeText(text).then(() => {
          console.log('[RichTextEditor] Copied to clipboard:', text);
          if (showClipboardNotifications) {
            toast({
              description: <div className="font-bold">Copied to clipboard</div>,
              duration: 1500,
              className: "rounded-full bg-foreground text-background w-fit px-4 py-2 border-none shadow-lg flex justify-center items-center h-8"
            });
          }
        }).catch(err => console.error('[RichTextEditor] Copy failed:', err));
      }
    };

    // Auto-paste on double-click
    const handleDoubleClick = async () => {
      if (disabled) return;

      try {
        const text = await navigator.clipboard.readText();
        console.log('[RichTextEditor] Pasting from clipboard:', text);
        if (text && editor) {
          // Use execCommand to replace selection with clipboard text
          document.execCommand('insertText', false, text);

          if (showClipboardNotifications) {
            toast({
              description: <div className="font-bold">Pasted</div>,
              duration: 1000,
              className: "rounded-full bg-foreground text-background w-fit px-4 py-2 border-none shadow-lg flex justify-center items-center h-8"
            });
          }
        }
      } catch (err) {
        console.error('[RichTextEditor] Paste failed:', err);
      }
    };

    editorElement.addEventListener('mouseup', handleMouseUp);
    editorElement.addEventListener('dblclick', handleDoubleClick);

    return () => {
      editorElement.removeEventListener('mouseup', handleMouseUp);
      editorElement.removeEventListener('dblclick', handleDoubleClick);
    };
  }, [editor, disabled, showClipboardNotifications, toast]);

  if (!editor) {
    return null;
  }

  const buttonClass = (isActive: boolean) => cn(
    "p-1.5 rounded-md transition-colors",
    isActive
      ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
  );

  return (
    <div ref={editorRef} className={cn("relative flex-1 group", className)}>
      <div
        className={cn(
          "w-full rounded-xl border border-white/5 transition-colors focus-within:border-primary/20 focus-within:bg-white dark:focus-within:bg-background group-hover:border-white/10 overflow-hidden bg-white dark:bg-background/80",
          disabled && "cursor-not-allowed"
        )}
      >
        <EditorContent editor={editor} />

        {/* Link Input Popover */}
        {showLinkInput && (
          <div className="absolute bottom-12 left-2 z-50 p-3 bg-popover border border-border rounded-lg shadow-lg min-w-[280px]">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Display Text</label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="e.g. Click here"
                  className="w-full px-2.5 py-1.5 text-sm bg-background border border-input rounded focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">URL</label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="e.g. https://example.com"
                  className="w-full px-2.5 py-1.5 text-sm bg-background border border-input rounded focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && linkUrl) addLink();
                    if (e.key === 'Escape') {
                      setShowLinkInput(false);
                      setLinkUrl('');
                      setLinkText('');
                    }
                  }}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => {
                    setShowLinkInput(false);
                    setLinkUrl('');
                    setLinkText('');
                  }}
                  className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground rounded hover:bg-muted/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={addLink}
                  disabled={!linkUrl}
                  className="px-3 py-1.5 text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded hover:bg-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Add Link
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="absolute bottom-0.5 left-0.5 right-0.5 h-10 flex items-center justify-between px-2 bg-white dark:bg-background/95 backdrop-blur-md rounded-b-xl border-t border-white/5 dark:border-white/[0.01]">
          <div className="flex items-center gap-0.5">
            {onAttach && (
              <button
                onClick={onAttach}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                title="Attach file"
                disabled={disabled}
              >
                <Paperclip className="h-4 w-4" />
              </button>
            )}
            {onAttach && (
              <div className="h-4 w-px bg-border/40 mx-1" />
            )}

            <button
              onClick={() => {
                editor.chain().focus().toggleBold().run();
                setTimeout(() => updateActiveStates(editor), 0);
              }}
              className={buttonClass(isBoldActive)}
              title="Bold"
              disabled={disabled}
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                editor.chain().focus().toggleItalic().run();
                setTimeout(() => updateActiveStates(editor), 0);
              }}
              className={buttonClass(isItalicActive)}
              title="Italic"
              disabled={disabled}
            >
              <Italic className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
                setTimeout(() => updateActiveStates(editor), 0);
              }}
              className={buttonClass(isBulletListActive)}
              title="Bulleted List"
              disabled={disabled}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
                setTimeout(() => updateActiveStates(editor), 0);
              }}
              className={buttonClass(isOrderedListActive)}
              title="Numbered List"
              disabled={disabled}
            >
              <ListOrdered className="h-4 w-4" />
            </button>
            {onImage && (
              <button
                onClick={onImage}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                title="Attach image"
                disabled={disabled}
              >
                <ImagePlus className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={() => {
                if (isLinkActive) {
                  removeLink();
                } else {
                  setShowLinkInput(true);
                }
              }}
              className={buttonClass(isLinkActive)}
              title={isLinkActive ? "Remove Link" : "Add Link"}
              disabled={disabled}
            >
              <LinkIcon className="h-4 w-4" />
            </button>

            {onScreenshot && (
              <>
                <div className="h-4 w-px bg-border/40 mx-1" />
                <button
                  onClick={onScreenshot}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                  title="Take screenshot"
                  disabled={disabled}
                >
                  <Camera className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onToggleRecording && (
              <button
                onClick={onToggleRecording}
                className={cn(
                  "p-1.5 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent",
                  isRecording
                    ? "text-red-500 bg-red-500/10 animate-pulse"
                    : "text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10"
                )}
                title={isRecording ? "Stop recording" : "Voice to text"}
                disabled={disabled}
              >
                <Mic className={cn("h-4 w-4", isRecording && "fill-red-500")} />
              </button>
            )}
            {onSend && (
              <button
                onClick={onSend}
                disabled={!canSend || disabled}
                className={cn(
                  "p-1.5 rounded-lg transition-all duration-200 disabled:hover:bg-transparent",
                  canSend
                    ? "text-emerald-500 hover:text-emerald-400 active:scale-90"
                    : "text-muted-foreground cursor-not-allowed"
                )}
                title="Send message"
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interim text overlay for voice recording */}
      {isRecording && interimText && (
        <div className="absolute top-3 left-4 right-4 text-muted-foreground/60 pointer-events-none">
          {interimText}
        </div>
      )}
    </div>
  );
});

RichTextEditor.displayName = 'RichTextEditor';
