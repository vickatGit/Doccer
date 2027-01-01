import { docApi } from "@/api";
import aiAvatar from "@/assets/mid_age_ai_sqr.jpg";
import star from "@/assets/stars.png";
import { checkType, getFileSizeMB, maxSize, rerieveFileInfos } from "@/helpers";
import { AppDispatch, RootState } from "@/store";
import { setChats, setSelectedChat } from "@/store/reducers/chat";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { subscribeToRoom, unsubscribeFromRoom } from "../../../config/ably";
import { useChatPagination } from "../hooks/useChatPagination";
import FilePanel from "./FIlePanel";
import FileUpload from "./FileUpload";
import FriendMessage from "./FriendMessage";
import Input from "./Input";
import StreamMessage from "./StreamMessage";
import UserMessage from "./UserMessage";

const ChatPage = () => {
  const navigate = useNavigate();
  const { chatId } = useParams();
  const chatState = useSelector((state: RootState) => state.chatReducer);
  const authState = useSelector((state: RootState) => state.authReducer);
  const dispatch = useDispatch<AppDispatch>();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isUserNearBottomRef = useRef(true);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const isPrependingRef = useRef(false);
  const prevChatIdRef = useRef<string | undefined>(undefined);
  const prevLastMsgIdRef = useRef<string | undefined>(undefined);
  const [responseStream, setResponseStream] = useState<string | null>("");
  const [isThinking, setIsThinking] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const isUploadingRef = useRef(false);
  const { messages, isLoading, hasMore, loadOlderMessages, addMessage } =
    useChatPagination(chatState.selectedChat?._id);
  const [open, setOpen] = useState(false);
  const chatStateRef = useRef(chatState);

  const [attachements, setAttachments] = useState<File[] | null>();
  const [fileInfos, setFileInfos] = useState<any[] | null>();
  const doesFileExist =
    open || (chatState.selectedChat?.files?.length || 0) <= 0;

  useEffect(() => {
    console.log(
      "open changed : ",
      open,
      open || (chatState.selectedChat?.files?.length || 0) <= 0
    );
  }, [open]);

  useEffect(() => {
    if (!chatId) return;
    if (chatState.chats === null) return;
    const chat = chatState.chats.find((c) => c._id === chatId);
    if (chat) {
      if (chatState.selectedChat?._id !== chat._id) {
        dispatch(setSelectedChat(chat));
      }
    } else {
      navigate("/chat", { replace: true });
    }
  }, [chatId, chatState.chats]);

  const fetchFileInfos = async () => {
    if (!attachements || attachements.length === 0) return;

    const infos = await Promise.all(
      Array.from(attachements).map((file: File) => rerieveFileInfos(file))
    );

    console.log("All file infos:", infos);
    // You can set state here if you want to store all file info
    setFileInfos(infos);
  };
  useEffect(() => {
    fetchFileInfos();
  }, [attachements]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("handleFileChange triggered");
    const files = e.target.files;

    if (!files || files.length === 0) {
      console.log("No files selected");
      return;
    }

    console.log(`Total files selected: ${files.length}`);
    const validFiles: File[] = [];
    const rejectedMessages: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      console.log(
        `\nProcessing file ${i + 1} of ${files.length}: ${file.name}`
      );
      console.log(`- File size: ${file.size} bytes`);
      console.log(`- File type: ${file.type}`);

      // Check type
      if (!checkType(file)) {
        console.log(`❌ ${file.name} failed type validation`);
        rejectedMessages.push(`${file.name} (unsupported file type)`);
        continue;
      } else {
        console.log(`✅ ${file.name} passed type validation`);
      }

      // Check size
      if (maxSize && getFileSizeMB(file.size) > maxSize) {
        console.log(
          `❌ ${file.name} failed size validation (${getFileSizeMB(
            file.size
          ).toFixed(2)} MB)`
        );
        rejectedMessages.push(`${file.name} (exceeds ${maxSize} MB limit)`);
        continue;
      } else if (maxSize) {
        console.log(
          `✅ ${file.name} passed size validation (${getFileSizeMB(
            file.size
          ).toFixed(2)} MB)`
        );
      }

      validFiles.push(file);
      console.log(`➡️ ${file.name} added to validFiles`);
    }

    if (rejectedMessages.length > 0) {
      setUploadError(`Skipped: ${rejectedMessages.join(", ")}`);
    } else {
      setUploadError(null);
    }

    if (validFiles.length === 0) {
      console.log("No valid files to upload");
    } else {
      console.log(`Total valid files: ${validFiles.length}`);
      validFiles.forEach((f, idx) => console.log(`- ${idx + 1}: ${f.name}`));
      setAttachments(validFiles);
    }

    // Clear input AFTER processing
    e.target.value = "";
    console.log("File input cleared");
  };

  const uploadFile = async (): Promise<boolean> => {
    if (isUploadingRef.current) return false;
    if (!attachements || attachements.length === 0 || !chatState.selectedChat) {
      console.log("No files to upload");
      return false;
    }

    isUploadingRef.current = true;
    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();

    // Append each file individually
    attachements?.forEach((file) => {
      formData.append("files", file); // use "files" if backend expects multiple
      console.log(`Appending file: ${file.name}`);
    });

    const targetChatId = chatState.selectedChat._id;

    try {
      const res = await docApi.post(`/api/chat/upload/${targetChatId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const rawFiles = Array.isArray(res.data?.files) ? res.data.files : [];
      const uploadedFiles = rawFiles.filter(
        (f: any) => f && typeof f === "object" && "url" in f
      );
      const currentChat = chatStateRef.current.selectedChat;
      if (currentChat && currentChat._id === targetChatId) {
        if (uploadedFiles.length > 0) {
          const updatedChat = {
            ...currentChat,
            files: [...(currentChat.files || []), ...uploadedFiles],
          };
          dispatch(setSelectedChat(updatedChat));
          const updatedChats = chatStateRef.current.chats?.map((c) =>
            c._id === targetChatId ? updatedChat : c
          );
          if (updatedChats) dispatch(setChats(updatedChats));
        }
        setFileInfos(null);
        setAttachments(null);
        setOpen(false);
      }

      console.log("Files uploaded successfully");
      return true;
    } catch (error: any) {
      console.error("Error uploading files:", error);
      const currentChat = chatStateRef.current.selectedChat;
      if (currentChat && currentChat._id === targetChatId) {
        setUploadError(
          error?.response?.data?.message ||
            "File upload failed. Please try again."
        );
      }
      return false;
    } finally {
      isUploadingRef.current = false;
      setIsUploading(false);
    }
  };

  const handleCloseUpload = () => {
    if (isUploadingRef.current) return;
    setOpen(false);
    setUploadError(null);
    setFileInfos(null);
    setAttachments(null);
  };

  useEffect(() => {
    chatStateRef.current = chatState;
  }, [chatState]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = el;

    // Handle pagination
    if (scrollTop === 0 && hasMore && !isLoading) {
      const prevScrollHeight = scrollHeight;
      isPrependingRef.current = true;
      loadOlderMessages()
        .then(() => {
          requestAnimationFrame(() => {
            el.scrollTop = el.scrollHeight - prevScrollHeight;
          });
        })
        .finally(() => {
          requestAnimationFrame(() => {
            isPrependingRef.current = false;
          });
        });
    }

    const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
    isUserNearBottomRef.current = distanceFromBottom < 150;
  };

  // Waits until container has rendered messages fully
  const scrollToBottom = () => {
    const container = messagesRef.current;
    if (!container) return;

    const tryScroll = (attempt = 0) => {
      // Avoid infinite loops if something's wrong
      if (attempt > 10) return;

      requestAnimationFrame(() => {
        // Wait for DOM height to grow
        if (container.scrollHeight > 0) {
          container.scrollTop = container.scrollHeight;
        } else {
          // Retry shortly if height not ready
          setTimeout(() => tryScroll(attempt + 1), 50);
        }
      });
    };

    tryScroll();
  };

  useEffect(() => {
    if (chatState.selectedChat?._id) {
      try {
        subscribeToRoom(chatState.selectedChat?._id, {
          onResponseStart: () => {
            console.log("room : onResponseStart");
            setStreamError(null);
            setIsThinking(true);
          },
          onStream: (payload: any) => {
            console.log("room : onStream");
            setIsThinking(false);
            setResponseStream((prev) => (prev ?? "") + (payload.chunk ?? ""));
            if (isUserNearBottomRef.current) {
              bottomRef.current?.scrollIntoView({ behavior: "auto" });
            }
          },
          onDone: (payload: any) => {
            console.log("room : onDone", payload);
            const targetChatId =
              payload?.roomId || chatStateRef.current.selectedChat?._id;
            const updateChats = (answer: string, chatName?: string) => {
              const chats = chatStateRef.current.chats?.map((c) => {
                const chat = { ...c };
                if (targetChatId && chat._id === targetChatId) {
                  if (answer) {
                    chat.lastAnswer = answer;
                  }
                  if (chatName) {
                    chat.name = chatName;
                  }
                }
                return chat;
              });
              if (chats) dispatch(setChats(chats));
              if (
                chatName &&
                chatStateRef.current.selectedChat?._id === targetChatId
              ) {
                dispatch(
                  setSelectedChat({
                    ...chatStateRef.current.selectedChat,
                    name: chatName,
                  })
                );
              }
            };
            setIsThinking(false);
            setResponseStream(null);
            addMessage(payload.final);
            updateChats(payload?.final?.msg, payload?.chatName);
          },
          onFailed: (payload: any) => {
            console.log("room : onFailed", payload);
            const targetChatId =
              payload?.roomId || chatStateRef.current.selectedChat?._id;
            const chats = chatStateRef.current.chats?.map((c) => {
              if (targetChatId && c._id === targetChatId && c.lastAnswer === "...") {
                return { ...c, lastAnswer: "Failed to generate response" };
              }
              return c;
            });
            if (chats) dispatch(setChats(chats));
            setIsThinking(false);
            setResponseStream(null);
            setStreamError(
              payload?.error?.message ||
                "Failed to generate a response. Please try again."
            );
          },
        });
      } catch (error) {
        console.log("error : ", error);
      }
    }
    return () => {
      if (chatState.selectedChat?._id) {
        try {
          unsubscribeFromRoom(chatState.selectedChat?._id);
        } catch (error) {
          console.log("error : ", error);
        }
      }
      setIsThinking(false);
      setStreamError(null);
      setResponseStream(null);
      setUploadError(null);
      setFileInfos(null);
      setAttachments(null);
      setOpen(false);
    };
  }, [chatState.selectedChat?._id]);

  useEffect(() => {
    const currentChatId = chatState.selectedChat?._id;
    const lastMsgId =
      messages && messages.length > 0
        ? messages[messages.length - 1]?._id
        : undefined;

    const chatChanged = prevChatIdRef.current !== currentChatId;
    const appendedNewMessage =
      lastMsgId !== undefined && lastMsgId !== prevLastMsgIdRef.current;

    prevChatIdRef.current = currentChatId;
    prevLastMsgIdRef.current = lastMsgId;

    if (messages && messages.length > 0 && !isPrependingRef.current) {
      if (chatChanged || appendedNewMessage) {
        scrollToBottom();
      }
    }
  }, [chatState.selectedChat?._id, messages]);

  return (
    <div className="relative p-1.5 sm:p-2 w-full h-dvh min-w-0">
      {chatState.selectedChat && (
        <div className="rounded-[1.5rem] sm:rounded-[2rem] overflow-hidden w-full h-full flex flex-col flex-1 overflow-y-auto px-3 sm:px-5 [background-image:linear-gradient(to_bottom,#F4F0F8,#F4F0F8,#F3F5ED,#F9EDF1,#F9EDF1)]">
          <div
            className="px-4 z-20 absolute rounded-[2rem] top-2 left-2 right-2 pt-2
             backdrop-blur-lg
             bg-gradient-to-b from-white/20 via-white/10 to-transparent
             shadow-[0_4px_30px_rgba(0,0,0,0.1)]"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
              maskImage:
                "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
            }}
          >
            <div className="w-full mt-1 flex justify-center ">
              {(!messages || messages.length === 0) && (
                <div className="w-10 h-10 bg-white rounded-lg p-2">
                  <img src={star}></img>
                </div>
              )}
              <div className="flex-1" />
              {(!messages || messages.length === 0) && (
                <p className="text-[1.5rem] font-medium">New Chat</p>
              )}

              <div className="flex-1" />

              <div
                className="absolute top-3 right-3 w-10 h-10 bg-white rounded-lg p-3 hover:bg-primary/10 cursor-pointer"
                onClick={() => {
                  dispatch(setSelectedChat(null));
                  navigate("/chat");
                }}
              >
                <XMarkIcon />
              </div>
            </div>
            <div className="w-full z-20 mt-2 sm:mt-3 pb-4 sm:pb-10">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="overflow-hidden rounded-full h-12 w-12 sm:h-22 sm:w-22 shrink-0">
                  <img
                    src={aiAvatar}
                    className="h-full w-full object-cover"
                  ></img>
                </div>
                <div className="flex flex-col min-w-0 pr-10">
                  <p className="text-sm sm:text-xl truncate">
                    Hi, {authState.user?.name}!
                  </p>
                  <p className="font-bold text-base sm:text-2xl leading-tight">{`${
                    (chatState.selectedChat?.files?.length || 0) > 0
                      ? "How Can I Help You ?"
                      : "Upload File to Start the Chat"
                  } `}</p>
                </div>
                <div className="flex-1"> </div>
              </div>
            </div>
          </div>
          {doesFileExist && (
            <div className="flex items-center justify-center absolute inset-0 px-4">
              <div className="w-full max-w-[25rem] h-[20rem] flex items-center justify-center">
                <FileUpload
                  onFileChange={handleFileChange}
                  fileInfos={fileInfos}
                  uploadFile={uploadFile}
                  setOpen={handleCloseUpload}
                  isUploading={isUploading}
                  uploadError={uploadError}
                />
              </div>
            </div>
          )}
          {!doesFileExist && (
            <div className="flex w-full h-full gap-2 sm:gap-10 min-w-0">
              <div
                className="w-full h-full px-1 sm:px-5 overflow-y-scroll flex-1 min-w-0 pb-28 sm:pb-40 pt-36 sm:pt-72"
                ref={messagesRef}
                onScroll={handleScroll}
              >
                {messages?.map((msg) =>
                  msg.type === "question" ? (
                    <UserMessage msg={msg} key={msg?._id} />
                  ) : (
                    <FriendMessage msg={msg} key={msg?._id} />
                  )
                )}
                {responseStream != null && responseStream != "" && (
                  <StreamMessage msg={responseStream} key={"response-stream"} />
                )}
                {isThinking && (!responseStream || responseStream === "") && (
                  <div className="flex justify-start mt-10">
                    <div className="rounded-[2rem] bg-white shadow-xl py-4 px-5 text-sm text-muted-foreground animate-pulse">
                      Thinking...
                    </div>
                  </div>
                )}
                {streamError && (
                  <div className="flex justify-start mt-4">
                    <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-2 text-xs text-red-700">
                      {streamError}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} key={"tracker"} />
              </div>
              {!chatState.selectedChat?.files ||
                (chatState.selectedChat?.files?.length !== 0 && (
                  <div className="flex flex-col justify-center">
                    <FilePanel files={chatState.selectedChat?.files} />
                  </div>
                ))}
            </div>
          )}
          {!doesFileExist && (
            <Input
              attachements={attachements}
              fileInfos={fileInfos}
              setFileInfos={setFileInfos}
              handleFileChange={handleFileChange}
              uploadFile={uploadFile}
              setOpen={setOpen}
              isBusy={isThinking || Boolean(responseStream)}
              isUploading={isUploading}
              setIsThinking={setIsThinking}
              setStreamError={setStreamError}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default ChatPage;
