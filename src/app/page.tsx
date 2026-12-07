import { Calculator } from "@/components/calculator";
import { Apart, Footer, LeftOut, Masthead, Rules, Sources } from "@/components/sections";

export default function Page() {
  return (
    <>
      <main>
        <Masthead />
        <Calculator />
        <Apart />
        <Rules />
        <LeftOut />
        <Sources />
      </main>
      <Footer />
    </>
  );
}
