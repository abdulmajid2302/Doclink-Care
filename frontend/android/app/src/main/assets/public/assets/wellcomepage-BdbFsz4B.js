import{u as x,j as t}from"./index-C4HL5oeO.js";import{r as i,d as h}from"./vendor-react-DczAvnXK.js";import"./vendor-pdf-MImfUGeb.js";import"./vendor-ui-CtCsgv-G.js";import"./vendor-utils-DhXgJQ-f.js";const f="/assets/logovideoo-CLcjmhOR.webm",g={en:{welcome:"Welcome to",tagline:"Book appointments easily and connect with doctors instantly.",getStarted:"Get Started"},ur:{welcome:"خوش آمدید",tagline:"آسانی سے اپوائنٹمنٹ بک کریں اور فوری طور پر ڈاکٹروں سے رابطہ کریں۔",getStarted:"شروع کریں"},sd:{welcome:"ڀلي ڪري آيا",tagline:"آساني سان اپائنٽمينٽ بڪ ڪريو ۽ فوري طور تي ڊاڪٽرن سان رابطو ڪريو.",getStarted:"شروع ڪريو"}},j=()=>{const{language:a}=x(),n=a==="ur"||a==="sd"?a:"en",r=g[n],s=n==="ur"||n==="sd",[e,o]=i.useState(!1),p=h(),m=i.useRef(null);return i.useEffect(()=>{const l=m.current;l&&l.play().catch(c=>{console.error("Video failed to play:",c),o(!0)});const d=setTimeout(()=>{o(!0)},4500);return()=>clearTimeout(d)},[]),t.jsxs("div",{className:"min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-4 md:p-6 transition-colors duration-300 relative overflow-hidden",children:[t.jsx("div",{className:"absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 rounded-full blur-[100px] pointer-events-none animate-pulse"}),t.jsx("div",{className:`flex-shrink-0 mb-8 md:mb-10 lg:mb-12 transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] transform ${e?"-translate-y-6 md:-translate-y-8 lg:-translate-y-10":"translate-y-0"}`,style:{willChange:"transform"},children:t.jsxs("video",{ref:m,autoPlay:!0,muted:!0,playsInline:!0,onEnded:()=>o(!0),className:"w-[280px] h-[280px] xs:w-[300px] xs:h-[300px] sm:w-[320px] sm:h-[320px] md:w-[340px] md:h-[340px] lg:w-[360px] lg:h-[360px] pointer-events-none select-none",style:{objectFit:"contain",display:"block"},children:[t.jsx("source",{src:f,type:"video/webm"}),"Your browser does not support the video tag."]})}),t.jsxs("div",{className:`w-full max-w-xl transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${e?"opacity-100 translate-y-0":"opacity-0 translate-y-8"} ${s?"local-font":""}`,dir:s?"rtl":"ltr",children:[t.jsx("style",{dangerouslySetInnerHTML:{__html:".local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }"}}),e&&t.jsxs("div",{className:"text-center space-y-6 md:space-y-8",children:[t.jsxs("div",{className:"animate-fadeInUp",style:{animationDelay:"0.1s"},children:[t.jsxs("h1",{className:"text-3xl md:text-5xl font-black text-[#0f172a] dark:text-slate-100 mb-3 tracking-tighter",children:[r.welcome," ",t.jsx("span",{className:"text-[#7ed957]",children:"Doc"}),t.jsx("span",{className:"text-[#38b6ff]",children:"Link"})]}),t.jsx("p",{className:"text-lg md:text-xl text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto leading-relaxed px-4",children:r.tagline})]}),t.jsx("div",{className:"animate-fadeInUp",style:{animationDelay:"0.3s"},children:t.jsx("button",{className:"w-full max-w-[320px] py-4.5 rounded-2xl bg-[#38b6ff] text-white text-lg font-black uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 hover:bg-[#2a9bdb] hover:scale-[1.02] transition-all duration-300 active:scale-[0.98] mx-auto border-2 border-transparent",onClick:()=>p("/role-selection"),children:r.getStarted})})]})]}),t.jsx("style",{children:`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeInUp {
          opacity: 0;
          animation: fadeInUp 0.8s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
        }
        
        /* Responsive adjustments */
        @media (max-height: 700px) and (max-width: 768px) {
          .flex-shrink-0 {
            transition-duration: 800ms !important;
          }
          
          .mb-8 {
            margin-bottom: 1.5rem !important;
          }
          
          video {
            width: 240px !important;
            height: 240px !important;
          }
          
          h1 {
            font-size: 1.75rem !important;
            margin-bottom: 0.5rem !important;
          }
          
          p {
            font-size: 0.95rem !important;
            margin-bottom: 0.5rem !important;
          }
          
          button {
            padding-top: 0.75rem !important;
            padding-bottom: 0.75rem !important;
            margin-top: 1rem !important;
          }
        }
        @media (max-height: 600px) {
          .flex-shrink-0 {
            transform: ${e?"translateY(-4px)":"translateY(0)"} !important;
            transition-duration: 700ms !important;
          }
          
          .mb-8 {
            margin-bottom: 1rem !important;
          }
          
          video {
            width: 220px !important;
            height: 220px !important;
          }
          
          .space-y-5 {
            gap: 0.75rem !important;
          }
          
          button {
            margin-top: 0.75rem !important;
            padding-top: 0.625rem !important;
            padding-bottom: 0.625rem !important;
          }
        }
        
        @media (max-width: 360px) {
          video {
            width: 250px !important;
            height: 250px !important;
          }
          
          h1 {
            font-size: 1.75rem !important;
          }
          
          p {
            font-size: 0.95rem !important;
          }
          
          button {
            font-size: 0.95rem !important;
            padding: 0.75rem !important;
          }
        }
        
        /* For very small screens */
        @media (max-width: 320px) {
          .flex-shrink-0 {
            transform: ${e?"translateY(-4px)":"translateY(0)"} !important;
          }
          
          video {
            width: 230px !important;
            height: 230px !important;
          }
          
          h1 {
            font-size: 1.5rem !important;
          }
          
          p {
            font-size: 0.9rem !important;
          }
          
          button {
            max-width: 280px !important;
            font-size: 0.9rem !important;
            padding: 0.625rem !important;
          }
        }
        
        /* Landscape mode adjustments */
        @media (orientation: landscape) and (max-height: 500px) {
          .min-h-screen {
            min-height: 100vh;
            padding: 1rem !important;
          }
          
          .flex-shrink-0 {
            transform: ${e?"translateY(-3px)":"translateY(0)"} !important;
            transition-duration: 600ms !important;
          }
          
          video {
            width: 180px !important;
            height: 180px !important;
          }
          
          .mb-8 {
            margin-bottom: 0.5rem !important;
          }
          
          .space-y-5 {
            gap: 0.5rem !important;
          }
          
          h1 {
            font-size: 1.5rem !important;
            margin-bottom: 0.25rem !important;
          }
          
          p {
            font-size: 0.85rem !important;
            margin-bottom: 0.25rem !important;
          }
          
          button {
            padding: 0.5rem !important;
            margin-top: 0.5rem !important;
            font-size: 0.9rem !important;
            max-width: 280px !important;
          }
        }
      `})]})};export{j as default};
