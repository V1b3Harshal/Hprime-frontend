import { sileo as baseSileo, SileoOptions } from "sileo";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, Zap } from "lucide-react";
import React from "react";

const withCustomStyling = (
    type: "success" | "error" | "warning" | "info" | "action",
    defaultIcon: React.ReactNode,
    defaultPosition: "top-center" | "bottom-right",
    opts: SileoOptions
) => {
    const styles = {
        success: { fill: "#262626", text: "text-emerald-400", desc: "text-neutral-400" },
        error: { fill: "#262626", text: "text-rose-400", desc: "text-neutral-400" },
        warning: { fill: "#262626", text: "text-amber-400", desc: "text-neutral-400" },
        info: { fill: "#262626", text: "text-sky-400", desc: "text-neutral-400" },
        action: { fill: "#262626", text: "text-white", desc: "text-neutral-400" },
    }[type];

    return baseSileo[type]({
        ...opts,
        icon: opts.icon || defaultIcon,
        fill: opts.fill || styles.fill,
        position: opts.position || defaultPosition,
        styles: {
            ...opts.styles,
            title: `${styles.text} font-semibold ${opts.styles?.title || ""}`,
            description: `${styles.desc} font-medium ${opts.styles?.description || ""}`,
        }
    });
};

export const sileo = {
    ...baseSileo,
    success: (opts: SileoOptions) => withCustomStyling("success", <CheckCircle2 className="w-5 h-5 text-emerald-400" />, "bottom-right", opts),
    error: (opts: SileoOptions) => withCustomStyling("error", <AlertCircle className="w-5 h-5 text-rose-400" />, "top-center", opts),
    warning: (opts: SileoOptions) => withCustomStyling("warning", <AlertTriangle className="w-5 h-5 text-amber-400" />, "top-center", opts),
    info: (opts: SileoOptions) => withCustomStyling("info", <Info className="w-5 h-5 text-sky-400" />, "bottom-right", opts),
    action: (opts: SileoOptions) => withCustomStyling("action", <Zap className="w-5 h-5 text-white" />, "bottom-right", opts),
};
