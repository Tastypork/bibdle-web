import type { ReactNode } from "react";
import { art } from "../assets/manifest";
import { BoardIcon, GuideIcon, TodayIcon } from "./icons";
import { useDark } from "./media";

export type TabId = "today" | "leaderboard" | "guide";

export interface TabItem {
  id: TabId;
  label: string;
  icon: ReactNode;
}

/** Practice has no server, so it has no leaderboard. A direct message has none either. */
export function tabsFor(practice: boolean, hasServer: boolean): TabItem[] {
  const tabs: TabItem[] = [{ id: "today", label: practice ? "Practice" : "Today", icon: <TodayIcon /> }];
  if (!practice && hasServer) tabs.push({ id: "leaderboard", label: "Leaderboard", icon: <BoardIcon /> });
  tabs.push({ id: "guide", label: "Guide", icon: <GuideIcon /> });
  return tabs;
}

export function Wordmark({ height = 36 }: { height?: number }) {
  const dark = useDark();
  return <img className="wordmark" src={dark ? art["A2.light"] : art["A2.dark"]} alt="Bibdle" width={Math.round((height * 1168) / 472)} height={height} style={{ height }} />;
}

/** The bottom tab bar on phones and tablets. */
export function TabBar({ tabs, current, onTab }: { tabs: TabItem[]; current: TabId; onTab: (tab: TabId) => void }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={tab.id === current ? "tab on" : "tab"}
          aria-current={tab.id === current ? "page" : undefined}
          data-testid={`tab-${tab.id}`}
          onClick={() => onTab(tab.id)}
        >
          <span className="tab-icon">{tab.icon}</span>
          <span className="tab-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** The same tabs in a top bar, for wide screens. */
export function TopNav({ tabs, current, onTab }: { tabs: TabItem[]; current: TabId; onTab: (tab: TabId) => void }) {
  return (
    <header className="topnav">
      <Wordmark height={34} />
      <nav className="topnav-tabs" aria-label="Main">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === current ? "topnav-tab on" : "topnav-tab"}
            aria-current={tab.id === current ? "page" : undefined}
            data-testid={`nav-${tab.id}`}
            onClick={() => onTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}

/** The title bar of a tab screen that is not Today. */
export function ScreenTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="screen-title">
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function Splash({ label }: { label: string }) {
  return (
    <div className="splash" role="status">
      <div className="splash-art" aria-hidden="true" />
      <div className="splash-copy">
        <Wordmark height={64} />
        <p className="splash-label">
          {label}
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </p>
      </div>
    </div>
  );
}
