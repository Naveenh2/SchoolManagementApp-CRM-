"use client";

import { useEditor, EditorContent, type JSONContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect } from 'react'
import { cn } from '@/lib/utils'
import { logger } from '@/lib/logger';
import {
    Bold,
    Italic,
    List,
    ListOrdered,
    Heading1,
    Heading2,
    Quote
} from 'lucide-react';

interface TipTapEditorProps {
    content: string | JSONContent;
    onChange: (val: JSONContent) => void;
    placeholder?: string;
    className?: string;
    type?: 'front' | 'back' | 'explanation';
    hideToolbar?: boolean;
}

// Helper to parse if it's a stringified JSON object
const getRefinedContent = (raw: string | JSONContent | null | undefined): JSONContent => {
    if (!raw) return { type: "doc", content: [] };

    if (typeof raw === 'object') {
        if ((raw)?.type === 'doc') return raw as JSONContent;
        return { type: "doc", content: [raw] } as JSONContent;
    }

    if (typeof raw === 'string' && raw.trim().startsWith('{')) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                if (parsed.type === 'doc') return parsed;
                // Handle legacy composite formats
                if (parsed.text && typeof parsed.text === 'string') return getRefinedContent(parsed.text);
                if (parsed.correct && typeof parsed.correct === 'string') return getRefinedContent(parsed.correct);
                if (parsed.type) return { type: "doc", content: [parsed] } as JSONContent;
            }
        } catch (e) {
            logger.error(e, "Error parsing content");
        }
    }

    return {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: String(raw) }] }]
    };
};

export function TipTapEditor({
    content,
    onChange,
    placeholder,
    className,
    type = 'explanation',
    hideToolbar = false
}: TipTapEditorProps) {

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
                code: false,
                codeBlock: false,
            }),
        ],
        content: getRefinedContent(content),
        editorProps: {
            attributes: {
                class: cn(
                    'prose prose-xs sm:prose-sm focus:outline-none min-h-[50px] p-1.5 bg-white transition-all w-full',
                    className
                ),
            },
        },
        onUpdate: ({ editor }) => {
            onChange(editor.getJSON());
        },
    });

    useEffect(() => {
        if (editor && content) {
            const currentJson = JSON.stringify(editor.getJSON());
            const refinedContent = getRefinedContent(content);
            const newJson = JSON.stringify(refinedContent);

            if (newJson !== currentJson) {
                editor.commands.setContent(refinedContent);
            }
        }
    }, [content, editor]);

    if (!editor) {
        return (
            <div className={cn('min-h-[150px] w-full rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 animate-pulse', className)} />
        );
    }

    const characterCount = editor.storage.characterCount?.characters?.() || editor.state.doc.textContent.length;

    return (
        <div className="relative flex flex-col w-full rounded-xl border-2 border-stone-200 bg-white overflow-hidden focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-100 transition-all">
            {/* Toolbar */}
            {!hideToolbar && (
                <div className="flex flex-wrap items-center gap-1 p-2 border-b bg-stone-50/50 sticky top-0 z-10">
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        active={editor.isActive('bold')}
                        icon={<Bold className="w-4 h-4" />}
                        title="Bold"
                    />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        active={editor.isActive('italic')}
                        icon={<Italic className="w-4 h-4" />}
                        title="Italic"
                    />

                    {(type === 'back' || type === 'explanation') && (
                        <>
                            <div className="w-px h-4 bg-stone-300 mx-1" />
                            <ToolbarButton
                                onClick={() => editor.chain().focus().toggleBulletList().run()}
                                active={editor.isActive('bulletList')}
                                icon={<List className="w-4 h-4" />}
                                title="Bullet List"
                            />
                            <ToolbarButton
                                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                                active={editor.isActive('orderedList')}
                                icon={<ListOrdered className="w-4 h-4" />}
                                title="Ordered List"
                            />
                        </>
                    )}

                    {type === 'explanation' && (
                        <>
                            <div className="w-px h-4 bg-stone-300 mx-1" />
                            <ToolbarButton
                                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                                active={editor.isActive('heading', { level: 1 })}
                                icon={<Heading1 className="w-4 h-4" />}
                                title="Heading 1"
                            />
                            <ToolbarButton
                                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                                active={editor.isActive('heading', { level: 2 })}
                                icon={<Heading2 className="w-4 h-4" />}
                                title="Heading 2"
                            />
                            <ToolbarButton
                                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                                active={editor.isActive('blockquote')}
                                icon={<Quote className="w-4 h-4" />}
                                title="Blockquote"
                            />
                        </>
                    )}
                </div>
            )}

            <div className="relative flex-1 cursor-text" onClick={() => editor.chain().focus().run()}>
                <EditorContent editor={editor} className="w-full" />
                {editor.isEmpty && placeholder && (
                    <div className="absolute top-2 left-2 text-stone-400 pointer-events-none text-xs sm:text-sm">
                        {placeholder}
                    </div>
                )}
            </div>

            {/* Footer info */}
            <div className="flex justify-end px-3 py-1 border-t bg-stone-50/30">
                <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider">
                    {characterCount} characters
                </span>
            </div>
        </div>
    )
}

function ToolbarButton({ onClick, active, icon, title }: { onClick: () => void, active: boolean, icon: React.ReactNode, title: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            className={cn(
                "p-1.5 rounded-md transition-colors hover:bg-stone-200",
                active ? "bg-violet-100 text-violet-600 hover:bg-violet-200" : "text-stone-600"
            )}
        >
            {icon}
        </button>
    );
}
