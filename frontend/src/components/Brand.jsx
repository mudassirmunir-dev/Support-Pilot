const paths = {
  check: "M4 12l5 5L20 6",
  chart: "M4 20V11m6 9V4m6 16v-7m6 7V8",
  book: "M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14",
  plane: "M3 10 21 3l-7 18-3-8-8-3Zm8 3L21 3",
  file: "M6 3h8l5 5v13H5V3h1Zm8 0v6h5M9 13h6m-6 4h4",
  chat: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Zm2 5h10M7 13h6",
  ticket: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V6Zm12 0v2m0 3v2m0 3v2",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};

export function Icon({ name }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export default function Brand() {
  return <span className="brand"><span className="mark"><Icon name="plane" /></span>SupportPilot</span>;
}
