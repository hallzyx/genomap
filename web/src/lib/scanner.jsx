import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n.jsx";

/**
 * Reads a QR with the device camera and hands back its text. The camera stays on this page: nothing
 * is recorded or uploaded, and the stream stops as soon as a code is read or the panel closes.
 */
export function QrScanner({ onCode, onClose }) {
  const { t } = useI18n();
  const video = useRef(null);
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    let stream;
    let frame = 0;
    let stopped = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped) return stream.getTracks().forEach((track) => track.stop());
        video.current.srcObject = stream;
        await video.current.play();
        const { default: jsQR } = await import("jsqr");
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        const tick = () => {
          const el = video.current;
          if (stopped || !el) return;
          if (el.readyState >= 2 && el.videoWidth) {
            canvas.width = el.videoWidth;
            canvas.height = el.videoHeight;
            context.drawImage(el, 0, 0);
            const found = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
            if (found?.data) { stopped = true; onCode(found.data); return; }
          }
          frame = requestAnimationFrame(tick);
        };
        tick();
      } catch (failure) {
        setProblem(failure?.name === "NotAllowedError" ? "denied" : "unavailable");
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return <div className="stack" style={{ width: "100%" }}>
    {problem ? <p className="gm-small" role="alert">{t(`scanner.${problem}`)}</p> : <>
      <video ref={video} muted playsInline aria-label={t("scanner.label")}
        style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 12, background: "#000" }} />
      <p className="gm-small">{t("scanner.help")}</p>
    </>}
    <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" onClick={onClose}>{t("common.close")}</button>
  </div>;
}
