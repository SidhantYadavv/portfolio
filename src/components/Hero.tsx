"use client";

import { useRef, useState } from "react";
import { DecodeName } from "@/components/DecodeName";
import { GitHubIcon, LinkedInIcon, MailIcon } from "@/components/icons";
import { ScopeBody } from "@/components/ScopeBody";
import { ScopeKnob } from "@/components/ScopeKnob";
import { ScopeTrace } from "@/components/ScopeTrace";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";

// A 300 Hz test signal at 1.5 V peak, read through the knobs.
const TIME_STEPS = ["5 ms", "2 ms", "1 ms", "500 µs", "200 µs"] as const;
const TIME_CYCLES = [15, 6, 3, 1.5, 0.6];
const VOLT_STEPS = ["5 V", "2 V", "1 V", "500 mV", "200 mV"] as const;
const VOLT_DIVS = [0.3, 0.75, 1.5, 3, 7.5];

// Slowest sweep at the most sensitive range finds a pulse.
const HEARTBEAT = { time: 0, volts: 4 };

export function Hero() {
  const [time, setTime] = useState(2);
  const [volts, setVolts] = useState(2);
  const [locked, setLocked] = useState(false);
  // Index of the project on screen; null is the scope's own test signal
  const [selected, setSelected] = useState<number | null>(null);
  const project = selected === null ? null : projects[selected];

  const textRef = useRef<HTMLDivElement>(null);
  const heartbeat =
    selected === null &&
    time === HEARTBEAT.time && volts === HEARTBEAT.volts;

  const social =
    "scope-key flex h-11 min-w-0 items-center justify-center gap-2 rounded-[6px] border border-ink/15 bg-panel px-2 font-medium text-ink transition-colors sm:justify-start sm:px-4";

  return (
    <section
      id="top"
      aria-label="Introduction"
      className="mx-auto flex h-svh min-h-[49rem] max-w-6xl flex-col justify-center px-4 pt-20 pb-8 sm:min-h-[34rem] sm:px-12 sm:pt-[6.25rem] sm:pb-12 xl:px-6"
    >
      <ScopeBody>
        {/* The bezel is only a border, so the screen can sit behind it in a real recess */}
        <div className="scope-bezel">
          <span aria-hidden className="scope-wall scope-wall-top" />
          <span aria-hidden className="scope-wall scope-wall-right" />
          <span aria-hidden className="scope-wall scope-wall-bottom" />
          <span aria-hidden className="scope-wall scope-wall-left" />
          <div className="scope-screen on-screen relative isolate flex min-h-[15rem] flex-1 flex-col overflow-hidden bg-screen text-screen-text shadow-[inset_0_0_60px_rgb(0_0_0/0.55)]">
            <ScopeTrace
              cycles={TIME_CYCLES[time]}
              amplitude={VOLT_DIVS[volts]}
              heartbeat={heartbeat}
              wave={project?.signal.wave ?? "test"}
              clearOf={textRef}
            />

            <div ref={textRef} className="relative">
              <div className="flex items-start justify-between gap-4 px-4 pt-3 font-mono text-[0.8125rem] text-screen-dim sm:px-6">
                <p className="tabular">
                  <span className="text-ch1">CH{project?.channel ?? 1}</span> {VOLT_STEPS[volts]}/div
                  <span className="ml-3 hidden sm:inline">
                    {TIME_STEPS[time]}/div
                  </span>
                </p>
                <p
                  className="flex items-center gap-2 tabular"
                  aria-live="polite"
                >
                  <span
                    aria-hidden
                    className={`size-2 rounded-full transition-colors duration-300 ${
                      locked ? "bg-ch1 shadow-[0_0_8px_var(--ch1)]" : "bg-ch1/35"
                    }`}
                  />
                  {heartbeat ? "72 BPM" : locked ? "Locked" : "Acquiring…"}
                </p>
              </div>

              <div className="grid gap-4 px-4 pt-4 sm:grid-cols-[auto_1fr] sm:gap-8 sm:px-6 sm:pt-6 lg:gap-12">
                <DecodeName
                  name={profile.name}
                  onLocked={() => setLocked(true)}
                  className="font-display text-[min(22vw,13svh)] leading-[0.8] font-extrabold tracking-[-0.01em] text-screen-text sm:text-[min(14.5vw,17svh,10.5rem)] lg:text-[min(11vw,17svh,10.5rem)]"
                />

                {/* Intro and project details share one cell, so switching never moves the trace */}
                <div className="grid max-w-[24rem] sm:self-end sm:justify-self-end sm:pb-1">
                  <div
                    className={`col-start-1 row-start-1 space-y-3 self-end transition-opacity duration-300 ${project ? "invisible opacity-0" : ""}`}
                  >
                    <p className="text-base leading-snug text-screen-text sm:text-lg [@media(min-height:760px)]:sm:text-xl">
                      {profile.tagline}
                      <span className="max-sm:hidden"> {profile.taglineMore}</span>
                    </p>
                    <dl className="grid gap-1 font-mono text-[0.8125rem] text-screen-dim">
                      <div className="flex gap-2">
                        <dt className="sr-only">Availability</dt>
                        <dd className="text-ch1">{profile.availability}</dd>
                      </div>
                    </dl>
                  </div>
                  <div
                    aria-live="polite"
                    className="col-start-1 row-start-1 self-end"
                  >
                    {project && (
                      <div key={project.channel} className="signal-in">
                        <p className="font-mono text-[0.8125rem] text-ch1">
                          {project.signal.label}
                        </p>
                        <p className="font-display text-[1.75rem] leading-none font-extrabold uppercase sm:mt-1 sm:text-[2.5rem]">
                          {project.signal.name}
                        </p>
                        <p className="mt-2 text-lg leading-snug max-sm:hidden">
                          {project.signal.line}
                        </p>
                        <a
                          href={`#project-${selected}`}
                          className="mt-1 inline-block py-1 font-medium text-ch1 underline decoration-ch1/40 hover:decoration-ch1 sm:mt-2"
                        >
                          See this project
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <span aria-hidden className="scope-glass" />
          </div>
        </div>

        <div className="scope-controls flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 px-2 pt-2 pb-4 sm:px-4 sm:pb-5">
          <div
            className="flex gap-x-6 sm:gap-x-8"
            role="group"
            aria-label="Scope controls — turn the knobs to change the waveform"
          >
            <ScopeKnob
              label="Time/div"
              steps={TIME_STEPS}
              value={time}
              onChange={setTime}
            />
            <ScopeKnob
              label="Volts/div"
              steps={VOLT_STEPS}
              value={volts}
              onChange={setVolts}
            />
          </div>

          <div
            role="group"
            aria-label="Channels: press one to put a project on the scope"
            className="flex gap-1.5 max-sm:w-full"
          >
            {projects.map((p, i) => {
              const on = selected === i;
              return (
                <button
                  key={p.channel}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Channel ${p.channel}: ${p.signal.name}`}
                  onClick={() => setSelected(on ? null : i)}
                  className={`scope-key flex h-11 items-center justify-center gap-2 rounded-[6px] border px-3 font-mono text-[0.8125rem] transition-colors max-sm:flex-1 ${
                    on
                      ? "scope-key-down border-ch1/60 bg-screen text-ch1"
                      : "border-ink/15 bg-panel text-ink-2 hover:border-ch1/60 hover:text-ink"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`size-1.5 rounded-full transition-colors ${
                      on ? "bg-ch1 shadow-[0_0_6px_var(--ch1)]" : "bg-ink-2/30"
                    }`}
                  />
                  CH{p.channel}
                  <span className="font-sans text-[0.9375rem] max-xl:hidden">
                    {p.signal.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
            <a
              href="#work"
              className="scope-key scope-key-lit inline-flex h-11 items-center justify-center rounded-[6px] bg-ch1 px-5 font-medium text-screen transition-colors hover:bg-[#ffd659]"
            >
              See my work
            </a>
            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="scope-key inline-flex h-11 items-center justify-center rounded-[6px] border border-ink/25 bg-panel-2 px-3 font-medium whitespace-nowrap sm:px-5 text-ink transition-colors hover:border-ink/60 hover:bg-panel-3"
            >
              Resume (PDF)
            </a>
            <ul
              aria-label="Find me online"
              className="col-span-2 grid grid-cols-3 gap-2 sm:flex"
            >
              <li>
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${social} hover:border-ch1/70 hover:text-ch1`}
                >
                  <GitHubIcon className="size-[18px] shrink-0" />
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${social} hover:border-ch1/70 hover:text-ch1`}
                >
                  <LinkedInIcon className="size-[18px] shrink-0" />
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${profile.email}`}
                  className={`${social} hover:border-ch1/70 hover:text-ch1`}
                >
                  <MailIcon className="size-[18px] shrink-0" />
                  <span className="sm:hidden">Email</span>
                  <span className="truncate max-sm:sr-only">
                    {profile.email}
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </ScopeBody>
    </section>
  );
}
