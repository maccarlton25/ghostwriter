"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const SCENES = [
  {
    id: "completion",
    title: "Inline completion",
    prompt: "Typing a thought and pressing Tab…",
    seedText: "Brainstorming new ways Ghostwriter can ",
    ghost: "spark ideas the moment I think of them.",
    type: "completion",
    helper: "Press Tab to accept the ghost text.",
    phases: ["typing", "ghost", "accepted"]
  },
  {
    id: "replacement",
    title: "Replacement",
    prompt: "Selecting text and pressing Tab to rewrite…",
    seedText:
      "Our onboarding intro feels too rushed. Some copy still sounds like placeholder text. We should add a friendly cue before the handoff.",
    replacement: {
      before: "Our onboarding intro feels too rushed.",
      target: "Some copy still sounds like placeholder text.",
      after: "We should add a friendly cue before the handoff."
    },
    ghost: "Now every line feels purposeful and guides each step.",
    type: "replacement",
    helper: "Select text + Tab for a fresh suggestion.",
    phases: ["typing", "selecting", "accepted"]
  }
];

export default function WelcomeModal({ open, onClose }) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [sceneCycleKey, setSceneCycleKey] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const typingTimerRef = useRef(null);
  const phaseTimerRef = useRef(null);

  const scene = SCENES[sceneIndex];
  const phase = scene.phases[phaseIndex];
  const typedText = scene.seedText.slice(0, typedCount);

  useEffect(() => {
    if (!open) return;
    clearTimers();
    setPhaseIndex(0);
    setTypedCount(0);
    const currentScene = SCENES[sceneIndex];
    typingTimerRef.current = startTyping(currentScene.seedText, setTypedCount, () => {
      if (currentScene.phases.length > 1) {
        setPhaseIndex(1);
      }
    });
    return () => {
      clearTimers();
    };
  }, [sceneIndex, open, sceneCycleKey]);

  useEffect(() => {
    if (!open) {
      clearTimers();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const currentScene = SCENES[sceneIndex];
    const currentPhase = currentScene.phases[phaseIndex];
    if (!currentPhase || currentPhase === "typing") return;
    const isLastPhase = phaseIndex === currentScene.phases.length - 1;
    const delay =
      currentPhase === "selecting"
        ? 900
        : currentPhase === "ghost"
        ? 1200
        : 1500;
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
    phaseTimerRef.current = setTimeout(() => {
      if (isLastPhase) {
        setPhaseIndex(0);
        setTypedCount(0);
        setSceneIndex((prev) => (prev + 1) % SCENES.length);
      } else {
        setPhaseIndex((prev) =>
          Math.min(prev + 1, currentScene.phases.length - 1)
        );
      }
    }, delay);
    return () => {
      if (phaseTimerRef.current) {
        clearTimeout(phaseTimerRef.current);
        phaseTimerRef.current = null;
      }
    };
  }, [phaseIndex, sceneIndex, open]);

  function clearTimers() {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }

  if (!open) return null;

  return (
    <div className="welcome-modal-overlay" role="dialog" aria-modal="true">
      <div className="welcome-modal">
        <div className="welcome-header">
          <Image
            src="/images/ghostwriter.png"
            alt="Ghostwriter logo"
            width={64}
            height={64}
            className="welcome-logo"
            priority
          />
          <div>
            <p className="welcome-kicker">Welcome to</p>
            <h2>Ghostwriter beta</h2>
            <p className="welcome-subtitle">
              Here’s a quick peek at inline completions and replacements. Hit Tab to drive ghost text anytime.
            </p>
          </div>
        </div>

        <div className="welcome-demo">
          <div className="demo-meta">
            <span className="demo-step">{scene.title}</span>
            <span className="demo-prompt">{scene.prompt}</span>
          </div>
          <div className={`demo-editor scene-${scene.id}`}>
            {scene.type === "completion" ? (
              <div className="demo-line">
                <span className="demo-typed">
                  {phase === "accepted"
                    ? scene.seedText + scene.ghost
                    : typedText}
                </span>
                {phase === "ghost" && (
                  <span className="ghost-inline demo-ghost ghost">
                    {scene.ghost}
                  </span>
                )}
              </div>
            ) : (
              <>
                {phase === "typing" ? (
                  <div className="demo-line">
                    <span className="demo-typed">{typedText}</span>
                  </div>
                ) : (
                  <div className="demo-line demo-replacement">
                    <span className="demo-text">{scene.replacement.before}</span>
                    <span
                      className={`demo-text highlight ${
                        phase === "selecting" ? "selected" : ""
                      } ${phase === "accepted" ? "accepted" : ""}`}
                    >
                      {phase === "accepted"
                        ? scene.ghost
                        : scene.replacement.target}
                    </span>
                    <span className="demo-text">{scene.replacement.after}</span>
                  </div>
                )}
              </>
            )}
          </div>
          <p className="demo-helper">{scene.helper}</p>
          <div className="demo-carousel">
            {SCENES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`carousel-dot ${
                  index === sceneIndex ? "active" : ""
                }`}
                onClick={() => {
                  if (index === sceneIndex) {
                    setSceneCycleKey((key) => key + 1);
                    setPhaseIndex(0);
                    setTypedCount(0);
                    clearTimers();
                  } else {
                    setPhaseIndex(0);
                    setTypedCount(0);
                    setSceneIndex(index);
                  }
                }}
                aria-label={`Show ${item.title} demo`}
              />
            ))}
          </div>
        </div>

        <div className="welcome-actions">
          <button type="button" className="ghost-button secondary" onClick={onClose}>
            Skip demo
          </button>
          <button
            type="button"
            className="ghost-button primary"
            onClick={() => {
              onClose();
            }}
          >
            Start writing
          </button>
        </div>
      </div>
    </div>
  );
}

function startTyping(text, setTypedCount, onComplete) {
  let index = 0;
  const timer = setInterval(() => {
    index += 1;
    if (index <= text.length) {
      setTypedCount(index);
    }
    if (index === text.length) {
      clearInterval(timer);
      if (onComplete) onComplete();
    }
  }, 50);
  return timer;
}
