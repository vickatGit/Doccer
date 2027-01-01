import { getAnswer } from "@/api";
import { AppDispatch, RootState } from "@/store";
import {
  addMessage,
  IMessage,
  removeMessage,
  setChats,
} from "@/store/reducers/chat";
import {
  ArrowUpTrayIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import React, { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { v4 as uuidv4 } from "uuid";

type Props = {
  handleFileChange: any;
  uploadFile: () => Promise<boolean>;
  attachements: File[] | null | undefined;
  setFileInfos: any;
  setOpen: any;
  fileInfos: any[] | null | undefined;
  isBusy?: boolean;
  isUploading?: boolean;
  setIsThinking: React.Dispatch<React.SetStateAction<boolean>>;
  setStreamError: React.Dispatch<React.SetStateAction<string | null>>;
};
const Input: React.FC<Props> = ({
  uploadFile,
  attachements,
  setOpen,
  isBusy = false,
  isUploading = false,
  setIsThinking,
  setStreamError,
}) => {
  const chatState = useSelector((state: RootState) => state.chatReducer);
  const userState = useSelector((state: RootState) => state.authReducer);
  const dispatch = useDispatch<AppDispatch>();
  const [question, setQuestion] = useState<string>("");
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);

  const handleUploadClick = () => {
    if (isUploading) return;
    setOpen(true);
  };

  const doesFileExist =
    Boolean(attachements?.length) ||
    (chatState.selectedChat?.files?.length || 0) > 0;
  const canSend =
    doesFileExist &&
    question.trim().length > 0 &&
    !isBusy &&
    !isSending &&
    !isUploading;

  const updateChats = (
    text: string,
    answer: string,
    type: "question" | "answer"
  ) => {
    const tempId = uuidv4();
    const chats = chatState.chats?.map((c) => {
      const chat = { ...c };
      if (chat._id === chatState.selectedChat?._id) {
        if (text) {
          chat.lastMessage = text;
        }
        if (answer) {
          chat.lastAnswer = answer;
        }
      }
      return chat;
    });

    const message: IMessage = {
      _id: tempId,
      chat: chatState.selectedChat?._id!,
      createdAt: Date.now().toString(),
      updateAt: Date.now().toString(),
      type: type,
      msg: type === "question" ? text : answer,
      userId: userState.user?._id!,
    };
    dispatch(addMessage(message));
    if (chats) dispatch(setChats(chats));
    setQuestion("");
    return tempId;
  };

  const submitQuestion = async () => {
    const trimmed = question.trim();
    if (
      !trimmed ||
      !doesFileExist ||
      !chatState.selectedChat ||
      isBusy ||
      isUploading ||
      isSendingRef.current
    ) {
      return;
    }

    isSendingRef.current = true;
    setIsSending(true);
    setStreamError(null);
    const prevChats = chatState.chats;
    const tempMsgId = updateChats(trimmed, "...", "question");
    setIsThinking(true);

    try {
      if (attachements && attachements.length > 0) {
        const uploaded = await uploadFile();
        if (!uploaded) {
          throw new Error("File upload failed. Please try again.");
        }
      }
      await getAnswer(chatState.selectedChat._id.toString(), trimmed);
    } catch (err: any) {
      setIsThinking(false);
      dispatch(removeMessage(tempMsgId));
      if (prevChats) dispatch(setChats(prevChats));
      setQuestion(trimmed);
      setStreamError(err?.message || "Failed to send message. Please try again.");
    } finally {
      setIsThinking(false);
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 h-fit pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-11 shrink-0 px-3 sm:px-10 md:px-28 bg-transparent">
      <div className="flex gap-4 z-100">
        {/* {fileInfos?.map((file) => {
          return (
            <FileCard
              name={file.name}
              logo={file.logo}
              firstFiveLines={file.firstFiveLines}
              showFade={true}
            />
          );
        })} */}
      </div>

      <div
        className="relative flex flex-col flex-1 py-2 border border-white/20 rounded-[2.5rem] mt-2 
               bg-white/10 backdrop-blur-lg shadow-[0_4px_30px_rgba(0,0,0,0.1)]"
      >
        <div className="flex w-full h-full items-center px-3 gap-2 ">
          {/* {!(chatState.selectedChat as any)?.file && ( */}

          <div
            className={`relative shrink-0 w-8 h-8 rounded-md p-2 ${
              isUploading ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
            }`}
            onClick={handleUploadClick}
            title="Upload files"
          >
            <ArrowUpTrayIcon className="w-full h-full" />
          </div>

          <textarea
            rows={1}
            disabled={isUploading}
            className="border-transparent focus:border-transparent outline-none text-base sm:text-sm flex-1 min-w-0 bg-transparent resize-none disabled:opacity-50"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSend) {
                  submitQuestion();
                }
              }
            }}
            value={question}
            placeholder={`${
              doesFileExist
                ? isBusy || isSending
                  ? "Generating response..."
                  : "Ask me anything..."
                : "Please Upload File to Start the Chat"
            }`}
            onChange={(e) => setQuestion(e.target.value)}
          />

          <button
            type="button"
            disabled={!canSend}
            onClick={() => {
              if (canSend) {
                submitQuestion();
              }
            }}
            title={
              !doesFileExist
                ? "Upload a file first"
                : isBusy || isSending
                ? "Generating response..."
                : isUploading
                ? "Uploading files..."
                : "Send message"
            }
            className={`bg-white w-10 h-10 flex justify-center items-center rounded-full shrink-0 transition ${
              canSend
                ? "cursor-pointer text-primary hover:bg-primary/5"
                : "cursor-not-allowed text-primary/30"
            }`}
          >
            {isBusy || isSending ? (
              <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            ) : (
              <PaperAirplaneIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Input;
