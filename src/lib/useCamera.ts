"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "starting" | "ready" | "denied" | "missing" | "busy" | "unsupported" | "lost";

/** Owns the webcam stream: only one is ever open, and it always gets closed. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");

  const close = useCallback(() => {
    stream.current?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  const start = useCallback(async (id?: string) => {
    if (!navigator.mediaDevices?.getUserMedia) return setStatus("unsupported");
    const mine = ++request.current;
    close();
    setStatus("starting");
    // 4:3 is the whole sensor on most cameras; 16:9 cuts off the top and bottom
    const size = { width: { ideal: 1920 }, height: { ideal: 1440 } };
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id }, ...size } : { facingMode: "user", ...size } });
      if (mine !== request.current) return s.getTracks().forEach((t) => t.stop()); // left or switched while asking
      stream.current = s;
      const track = s.getVideoTracks()[0];
      track.onended = () => { close(); setStatus("lost"); };
      // phones that can switch to a wide lens start with it
      const lens = (track.getCapabilities?.() as { zoom?: { min: number; max: number } } | undefined)?.zoom;
      if (lens && lens.min < 1 && lens.max >= 1) await track.applyConstraints({ advanced: [{ zoom: lens.min } as MediaTrackConstraintSet] }).catch(() => {});
      const el = video.current;
      if (el) { el.srcObject = s; await el.play().catch(() => {}); }
      if (mine !== request.current) return;
      setDeviceId(track.getSettings().deviceId ?? id ?? "");
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"));
      setStatus("ready");
    } catch (e) {
      if (mine !== request.current) return;
      close();
      const name = (e as DOMException).name;
      setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : name === "NotFoundError" || name === "OverconstrainedError" ? "missing" : "busy");
    }
  }, [close]);

  const stop = useCallback(() => { request.current++; close(); setStatus("idle"); }, [close]);

  useEffect(() => {
    const md = navigator.mediaDevices;
    const refresh = async () => { if (stream.current) setDevices((await md.enumerateDevices()).filter((d) => d.kind === "videoinput")); };
    md?.addEventListener?.("devicechange", refresh);
    return () => { md?.removeEventListener?.("devicechange", refresh); request.current++; close(); };
  }, [close]);

  const next = useCallback(() => {
    if (devices.length < 2) return;
    const i = devices.findIndex((d) => d.deviceId === deviceId);
    void start(devices[(i + 1) % devices.length].deviceId);
  }, [devices, deviceId, start]);

  return { video, status, devices, deviceId, start, stop, next };
}

type Source = HTMLVideoElement | ImageBitmap;
const sizeOf = (src: Source) => ("videoWidth" in src ? [src.videoWidth, src.videoHeight] : [src.width, src.height]);

/** Fills a canvas with the middle of the camera picture; a zoom of 1 shows as much as fits. */
export function drawView(cv: HTMLCanvasElement, src: Source, mirror: boolean, zoom: number) {
  const c = cv.getContext("2d", { willReadFrequently: true })!, { width: W, height: H } = cv, [sw, sh] = sizeOf(src);
  const w = Math.min(sw, (sh * W) / H) / zoom, h = (w * H) / W;
  c.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? W : 0, 0);
  c.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H);
  c.setTransform(1, 0, 0, 1, 0, 0);
}

/** Crop a frame or image to `aspect`, optionally mirrored and zoomed. */
export function grab(src: Source, aspect: number, maxW: number, mirror: boolean, zoom = 1) {
  const [sw, sh] = sizeOf(src);
  if (!sw || !sh) return null;
  const w = Math.round(Math.min(maxW, Math.max(Math.min(sw, sh * aspect) / zoom, 960)));
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = Math.round(w / aspect);
  drawView(cv, src, mirror, zoom);
  return cv;
}
