export function AnimatedFace({ className }: { className?: string }) {
    return (
        <div className={className}>
            <style dangerouslySetInnerHTML={{
                __html: `
                .animated-face {
                    display: block;
                    width: 100%;
                    height: auto;
                }
                .animated-face__eyes,
                .animated-face__eye-lid,
                .animated-face__mouth-left,
                .animated-face__mouth-right,
                .animated-face__nose,
                .animated-face__pupil {
                    animation: eyes 1s 0.3s cubic-bezier(0.65, 0, 0.35, 1) forwards;
                }
                .animated-face__eye-lid,
                .animated-face__pupil {
                    animation-duration: 4s;
                    animation-delay: 1.3s;
                    animation-iteration-count: infinite;
                }
                .animated-face__eye-lid {
                    animation-name: eye-lid;
                }
                .animated-face__mouth-left,
                .animated-face__mouth-right {
                    animation-timing-function: cubic-bezier(0.33, 1, 0.68, 1);
                }
                .animated-face__mouth-left {
                    animation-name: mouth-left;
                }
                .animated-face__mouth-right {
                    animation-name: mouth-right;
                }
                .animated-face__nose {
                    animation-name: nose;
                }
                .animated-face__pupil {
                    animation-name: pupil;
                }

                @keyframes eye-lid {
                    from, 40%, 45%, to { transform: translateY(0); }
                    42.5% { transform: translateY(17.5px); }
                }
                @keyframes eyes {
                    from { transform: translateY(112.5px); }
                    to { transform: translateY(15px); }
                }
                @keyframes pupil {
                    from, 37.5%, 40%, 45%, 87.5%, to { stroke-dashoffset: 0; transform: translate(0, 0); }
                    12.5%, 25%, 62.5%, 75% { stroke-dashoffset: 0; transform: translate(-35px, 0); }
                    42.5% { stroke-dashoffset: 35; transform: translate(0, 17.5px); }
                }
                @keyframes mouth-left {
                    from, 50% { stroke-dashoffset: -102; }
                    to { stroke-dashoffset: 0; }
                }
                @keyframes mouth-right {
                    from, 50% { stroke-dashoffset: 102; }
                    to { stroke-dashoffset: 0; }
                }
                @keyframes nose {
                    from { transform: translate(0, 0); }
                    to { transform: translate(0, 22.5px); }
                }
            `}} />
            <svg className="animated-face" viewBox="0 0 320 380" aria-label="A 404 becomes a face, looks to the sides, and blinks. The 4s slide up, the 0 slides down, and then a mouth appears.">
                <g
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="25"
                >
                    <g className="animated-face__eyes" transform="translate(0, 112.5)">
                        <g transform="translate(15, 0)">
                            <polyline className="animated-face__eye-lid" points="37,0 0,120 75,120" />
                            <polyline className="animated-face__pupil" points="55,120 55,155" strokeDasharray="35 35" />
                        </g>
                        <g transform="translate(230, 0)">
                            <polyline className="animated-face__eye-lid" points="37,0 0,120 75,120" />
                            <polyline className="animated-face__pupil" points="55,120 55,155" strokeDasharray="35 35" />
                        </g>
                    </g>
                    <rect className="animated-face__nose" rx="4" ry="4" x="132.5" y="112.5" width="55" height="155" />
                    <g strokeDasharray="102 102" transform="translate(65, 334)">
                        <path className="animated-face__mouth-left" d="M 0 30 C 0 30 40 0 95 0" strokeDashoffset="-102" />
                        <path className="animated-face__mouth-right" d="M 95 0 C 150 0 190 30 190 30" strokeDashoffset="102" />
                    </g>
                </g>
            </svg>
        </div>
    )
}
