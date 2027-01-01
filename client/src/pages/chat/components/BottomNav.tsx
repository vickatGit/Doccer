import { resetDocApi } from "@/api";
import { closeAbly } from "@/config/ably";
import { AppDispatch, RootState } from "@/store";
import { setUser } from "@/store/reducers/auth";
import { resetChatState } from "@/store/reducers/chat";
import {
  ArrowRightEndOnRectangleIcon,
  BookmarkIcon,
  Cog6ToothIcon,
  HomeIcon,
} from "@heroicons/react/24/outline";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const userState = useSelector((state: RootState) => state.authReducer);

  const navItems = [
    { path: "/chat", icon: <HomeIcon />, label: "Home", enabled: true },
    {
      path: "/bookmarks",
      icon: <BookmarkIcon />,
      label: "Bookmark",
      enabled: false,
    },
    {
      path: "/profile",
      icon: (
        <div className="w-7 h-7 shrink-0 bg-black rounded-full overflow-hidden ">
          <img
            src={userState.user?.img}
            alt="Profile"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="object-cover w-full h-full"
          />
        </div>
      ),
      label: "Profile",
      enabled: false,
    },
    {
      path: "/settings",
      icon: <Cog6ToothIcon />,
      label: "Settings",
      enabled: false,
    },
  ];

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[90%] max-w-md px-6 py-2 flex justify-around items-center rounded-3xl bg-white/20 backdrop-blur-xl border border-white/30 shadow-[0_8px_24px_rgba(0,0,0,0.15)] z-50">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <div
            key={item.path}
            title={item.enabled ? item.label : `${item.label} (coming soon)`}
            onClick={() => {
              if (item.enabled) navigate(item.path);
            }}
            className={`flex w-10 h-10 p-2 flex-col items-center justify-center gap-1 text-sm transition-all ${
              !item.enabled
                ? "text-gray-400 opacity-50 cursor-not-allowed"
                : isActive
                ? "text-[#2684fc] scale-110 cursor-pointer"
                : "text-gray-700 hover:text-purple-400 cursor-pointer"
            }`}
          >
            {item.icon}
          </div>
        );
      })}
      <div
        className={`flex w-10 h-10 p-2 flex-col items-center justify-center gap-1 text-sm transition-all text-gray-700 text-purple-400"
        }`}
        onClick={() => {
          localStorage.removeItem("authToken");
          localStorage.removeItem("chatId");
          resetDocApi();
          closeAbly();
          dispatch(setUser(null));
          dispatch(resetChatState());
          navigate("/");
        }}
      >
        {<ArrowRightEndOnRectangleIcon />}
      </div>
    </div>
  );
};

export default BottomNav;
