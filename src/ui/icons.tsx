const P: Record<string, string> = {
  step: 'M4 4l9 8-9 8zM16 4h3v16h-3z', back: 'M20 4l-9 8 9 8zM5 4h3v16H5z', play: 'M6 4l14 8-14 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', stop: 'M5 5h14v14H5z',
  reset: 'M12 5V1L6 6l6 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z', skip: 'M3 4l8 8-8 8zM11 4l8 8-8 8zM19 4h3v16h-3z',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.4L5.4 4l2.8 2.8-1.4 1.4zM15.8 17.2l1.4-1.4L20 18.600l-1.400 1.400zM4 18.600l2.800-2.800 1.400 1.400L5.400 20zM15.800 6.800L18.600 4 20 5.400l-2.800 2.800z', moon: 'M20 14A9 9 0 0 1 10 4a8.500 8.500 0 1 0 10 10z',
  menu: 'M3 5h18v2.5H3zM3 10.75h18v2.5H3zM3 16.5h18v2.5H3z', close: 'M5.5 3.7L12 10.2l6.5-6.5 1.8 1.8L13.8 12l6.5 6.5-1.8 1.8L12 13.8l-6.5 6.5-1.8-1.8L10.2 12 3.7 5.5z',
  build: 'M21 6l-4 4-3-3 4-4a5 5 0 0 0-6.500 6.300L3 17.800 6.200 21l8.500-8.500A5 5 0 0 0 21 6z',
};
export const Icon = ({ n }: { n: string }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>;
