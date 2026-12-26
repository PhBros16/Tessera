type P = { className?: string; size?: number };
const base = (size = 24) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

export const FlameIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className} fill="currentColor" strokeWidth={1.6}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" /></svg>
);
export const HomeIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M4 11.5 12 5l8 6.5" /><path d="M6 10.5V19a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1v-8.5" /></svg>);
export const ChatIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /><path d="M8 10h8M8 13h5" /></svg>);
export const BookIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" /><path d="M9 7.5h6" /></svg>);
export const ChartIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M5 20V11M12 20V4M19 20v-6" /></svg>);
export const LockIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><rect x="5" y="11" width="14" height="9" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>);
export const TimerIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V9.8M9.5 3h5M18 6.5l1.2-1.2" /></svg>);
export const StarIcon = ({ className, size }: P) => (<svg {...base(size)} className={className} fill="currentColor" stroke="none"><path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" /></svg>);
export const EyeIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></svg>);
export const EyeOffIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M4 4l16 16" /><path d="M9.9 5.7A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.2 3.9M6.1 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 3.2-.6" /><path d="M10 10a2.8 2.8 0 0 0 4 4" /></svg>);
export const AlertIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.2v.1" /></svg>);
export const MailIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><rect x="3" y="5.5" width="18" height="13" rx="3.5" /><path d="m4.5 8 7.5 5.5L19.5 8" /></svg>);
export const ArrowIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const LogoutIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M14 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h9" /></svg>);
export const SparkIcon = ({ className, size }: P) => (<svg {...base(size)} className={className} fill="currentColor" stroke="none"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /></svg>);
export const PlusIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M12 5v14M5 12h14" /></svg>);
export const ChevronIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="m9 6 6 6-6 6" /></svg>);
export const CloseIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const SpeakerIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg>);
export const CheckIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>);
export const FlipIcon = ({ className, size }: P) => (<svg {...base(size)} className={className}><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" /></svg>);
