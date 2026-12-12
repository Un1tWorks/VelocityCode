import { LangRoot } from "./_components/lang-root";

// Cine a ales engleza nu vede o clipă textul în română: pagina stă ascunsă până pornește, cel mult trei secunde.
const wait = `try{var l=new URLSearchParams(location.search).get("lang");if(l==="en"||(l!=="ro"&&localStorage.getItem("bopit.lang")==="en")){var s=document.createElement("style");s.id="lang-wait";s.textContent="body{visibility:hidden}";document.head.appendChild(s);setTimeout(function(){s.remove()},3000)}}catch(e){}`;

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: wait }} />
      <LangRoot>{children}</LangRoot>
    </>
  );
}
