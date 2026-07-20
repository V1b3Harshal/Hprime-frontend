import { cn } from "@/lib/utils"
import { Enter } from "@/components/ui/enter"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function SectionHeader({ title, icon: Icon, colorClass }: { title: string, icon?: any, colorClass?: string }) {
    return (
        <Enter duration={0.8} y={15}>
            <div className="flex items-center gap-3 md:gap-4 mb-2 md:mb-6 group pl-2 md:pl-0">
                <div className="w-1.5 h-6 md:h-8 bg-red-600 rounded-full" />
                {Icon && <Icon className={cn("w-5 h-5 md:w-6 md:h-6 text-white/60", colorClass)} />}
                <h3 className={cn("text-white font-extrabold text-sm sm:text-base uppercase tracking-wider drop-shadow-sm", colorClass)}>{title}</h3>
            </div>
        </Enter>
    )
}
