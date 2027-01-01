import { useEffect } from "react";

import { setupDocApi } from "@/api";
import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import chatbot from "../../assets/chatbot.png";
import check from "../../assets/check.png";
import files from "../../assets/files.png";

const index = () => {
  const navigate = useNavigate();
  const login = useGoogleLogin({
    flow: "auth-code",
    onSuccess: async (auth) => {
      const env = import.meta.env.VITE_ENV;
      const devBaseurl = import.meta.env.VITE_DEV_BASE_URL;
      const prodBaseurl = import.meta.env.VITE_PROD_BASE_URL;
      const baseUrl = env === "dev" ? devBaseurl : prodBaseurl;
      const res = await axios.post(`${baseUrl}/api/auth/google`, {
        token: auth.code,
      });
      const authToken = res.data.authToken;
      localStorage.setItem("authToken", authToken);
      setupDocApi(authToken);
      navigate("/chat");
    },
  });
  useEffect(() => {
    const authToken = localStorage.getItem("authToken");
    if (authToken && authToken.trim()) {
      navigate("/chat");
    }
  }, []);

  return (
    <div className="relative flex justify-center min-h-dvh w-full items-center overflow-y-auto px-5 py-20 [background:radial-gradient(145%_135%_at_50%_10%,#000_30%,#7D50DC_50%,#E5DCFA_70%)] ">
      <div className="absolute top-5 right-5 flex gap-2">
        {/* Login */}
        {/* <div
          onClick={() => login()}
          className="
      bg-primary px-5 py-1 rounded-full cursor-pointer shadow-2xl
      border-2 border-transparent 
      hover:border-[#613EAB] 
      transition
    "
        >
          <p className="text-secondary text-[0.7rem] font-bold">Login</p>
        </div> */}

        {/* Signup */}
        <div
          className="
      bg-secondary px-5 py-1.5 rounded-full cursor-pointer shadow-2xl
      border-2 border-transparent 
      hover:border-[#613EAB] 
      transition
    "
          onClick={() => login()}
        >
          <p className="text-primary text-xs font-bold">Login</p>
        </div>
      </div>

      <div className="w-full max-w-2xl flex flex-col justify-center items-center px-2">
        <div className="flex items-center w-full max-w-[16rem] sm:max-w-sm justify-between">
          <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden p-1.5 sm:p-2 border border-[#2B1E52]">
            <div className="w-full h-full rounded-full border border-[#2B1E52] p-2.5 sm:p-3.5 flex items-center justify-center">
              <img src={files} alt="Documents" className="w-full h-full object-contain" />
            </div>
          </div>
          <hr className="flex-1 min-w-4 border-[#2B1E52] border-[0.05rem]" />
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-full overflow-hidden p-3 sm:p-4 border border-[#2B1E52] flex items-center justify-center [background:radial-gradient(145%_135%_at_50%_10%,#000_30%,#7D50DC_80%,#E5DCFA_95%)]">
            <img src={chatbot} alt="Doccer AI" className="w-full h-full object-contain" />
          </div>
          <hr className="flex-1 min-w-4 border-[#2B1E52] border-[0.05rem]" />
          <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden p-1.5 sm:p-2 border border-[#2B1E52]">
            <div className="w-full h-full rounded-full border border-[#2B1E52] p-2.5 sm:p-3.5 flex items-center justify-center">
              <img src={check} alt="Answers" className="w-full h-full object-contain" />
            </div>
          </div>
        </div>
        <p className="text-3xl sm:text-5xl font-medium text-center leading-tight sm:leading-[4rem] mt-10 sm:mt-16 text-white">
          Because Reading the Whole Document Is Overrated
        </p>
        <p className="text-sm sm:text-base font-medium text-center mt-4 sm:mt-5 text-[#d5cedc]">
          Skip the hassle of skimming.
          <br /> Upload, ask, and move on like a boss.
        </p>

        <div
          onClick={() => login()}
          className="
        bg-white px-8 py-2.5 rounded-full mt-10 sm:mt-16 cursor-pointer shadow-2xl"
        >
          <p className="text-sm font-medium text-black">Get Started</p>
        </div>
      </div>
    </div>
  );
};

export default index;
