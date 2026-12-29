"use client";
import { useWedding } from "./WeddingProvider";
import { honoree } from "@/lib/wedding";
import Photo from "./Photo";
import Monogram from "./Monogram";
import Words from "./Words";

export default function ThankYou() {
  const wedding = useWedding();
  const [line1, line2] = wedding.thanks.title;
  return (
    <section id="thanks" className="thanks">
      <div className="bg-photo kenburns"><Photo name="thanks" alt="" /></div>
      <div className="shade" />
      <div className="thanks-inner">
        <Words k="thanks.eyebrow" className="thanks-eyebrow reveal" />
        <h2 className="thanks-title reveal d1">
          <span className="thanks-script">{line1.replace(/,\s*$/, "")}</span>
          {line2 && <span className="thanks-sub">{line2}</span>}
        </h2>
        <p className="thanks-body reveal d2">{wedding.thanks.body}</p>
        <div className="thanks-sign reveal d3">
          <Words as="span" k="thanks.sign" className="thanks-with" />
          <span className="thanks-names">{honoree(wedding)}</span>
          <span className="thanks-seal"><Monogram /></span>
        </div>
      </div>
    </section>
  );
}
