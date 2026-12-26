import React from 'react';
import { Monitor } from 'lucide-react';
import { WorkspaceDirectory } from '../../WorkspaceDirectory.jsx';

export default function MobileMore({ go, simDevice, nightSetting, setNight }) {
  return (
    <div className="m-screen-stack mobile-directory">
      <h1 className="m-screen-title">Workspace menu</h1>
      <fieldset className="m-night-setting">
        <legend>Night view</legend>
        <p>Black screen, warm dim light and only the night-time buttons.</p>
        <div>
          {[['off', 'Off'], ['on', 'On'], ['auto', '9 pm to 6 am']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={nightSetting === value} onClick={() => setNight(value)}>{label}</button>
          ))}
        </div>
      </fieldset>
      <WorkspaceDirectory go={go} compact/>

      {!simDevice && (
        <a className="btn m-full-btn" href="/">
          <Monitor size={15} />
          Switch to PC / Browser Version
        </a>
      )}
    </div>
  );
}
