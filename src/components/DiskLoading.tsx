type DiskLoadingProps = { gameTitle: string; driveActive: boolean };

export function DiskLoading({ gameTitle, driveActive }: DiskLoadingProps) {
  return (
    <div className="loading-screen" role="status" aria-live="polite" data-testid="status-disk-loading">
      <div className="screen-eyebrow">Independent game collection</div>
      <h2 className="loading-title">Loading {gameTitle}</h2>
      <p className="loading-command">LOAD &quot;*&quot;,8,1</p>
      <div className="drive-area">
        <div className="drive-label">Drive 08 · disk activity</div>
        <div className="drive-lights" aria-label={driveActive ? 'Floppy drive active' : 'Floppy drive idle'}>
          <span className={`drive-light ${driveActive ? 'active' : ''}`} />
          <span className="drive-light" />
          <span className="drive-light" />
        </div>
        <div className="load-progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}
