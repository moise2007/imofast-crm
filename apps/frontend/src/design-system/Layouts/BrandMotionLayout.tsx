
import type { ReactNode } from "react";
import {
    motion,
    animate,
    useMotionValue,
    useTransform,
    useInView,
    useReducedMotion,
} from "framer-motion";
import { useEffect, useRef } from "react";

type Statistic = {
    label: string;
    value: number;
    suffix?: string;
    prefix?: string;
};

type BrandMotionLayoutProps = {
    children: ReactNode;
    className?: string;
    backgroundImage?: string;
    leftStats?: Statistic[];
    rightStats?: Statistic[];
};

function StatisticCard({
    stat,
    index,
    side,
}: {
    stat: Statistic;
    index: number;
    side: "left" | "right";
}) {
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useInView(ref, { once: true });
    const shouldReduceMotion = useReducedMotion();

    const count = useMotionValue(0);

    const roundedValue = useTransform(count, (latest) =>
        Math.round(latest).toLocaleString("fr-FR")
    );

    useEffect(() => {
        if (!isInView) return;

        if (shouldReduceMotion) {
            count.set(stat.value);
            return;
        }

        const controls = animate(count, stat.value, {
            duration: 2,
            ease: "easeOut",
        });

        return () => controls.stop();
    }, [isInView, stat.value, shouldReduceMotion, count]);

    return (
        <motion.div
            initial={
                shouldReduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: side === "left" ? -35 : 35,
                    }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={{
                duration: 0.8,
                delay: index * 0.2,
                ease: "easeOut",
            }}
            className="w-full"
        >
            <motion.div
                ref={ref}
                animate={
                    shouldReduceMotion
                        ? {}
                        : { y: [0, -8, 0] }
                }
                transition={{
                    duration: 4 + index * 0.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="
                    rounded-2xl
                    border border-border-subtle
                    bg-surface/80
                    backdrop-blur-xl
                    shadow-xl
                    px-3 py-4
                    sm:px-5 sm:py-5
                    text-center
                "
            >
                <div className="
                    flex items-center justify-center
                    gap-1
                    text-lg sm:text-2xl
                    font-bold
                    text-primary
                    tabular-nums
                ">
                    {stat.prefix}

                    <motion.span>
                        {roundedValue}
                    </motion.span>

                    {stat.suffix}
                </div>

                <p className="
                    mt-2
                    text-[10px] sm:text-xs
                    font-medium
                    leading-snug
                    text-text-secondary
                ">
                    {stat.label}
                </p>
            </motion.div>
        </motion.div>
    );
}

export default function BrandMotionLayout({
    children,
    className = "",
    backgroundImage,
    leftStats = [],
    rightStats = [],
}: BrandMotionLayoutProps) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <div className="
            relative isolate
            min-h-full w-full
            overflow-hidden
            bg-background
            flex items-center justify-center
            px-4 py-10 sm:px-6
        ">

            {/* Image animée */}
            <div
                aria-hidden="true"
                className="
                    absolute inset-0
                    pointer-events-none
                    overflow-hidden
                "
            >
                <motion.div
                    className="
                        absolute inset-[-15%]
                        bg-no-repeat
                        bg-center
                        bg-contain
                        opacity-[0.65]
                    "
                    style={{
                        backgroundImage: backgroundImage
                            ? `url(${backgroundImage})`
                            : undefined,
                    }}
                    animate={
                        shouldReduceMotion
                            ? {}
                            : {
                                x: [0, 20, -15, 0],
                                y: [0, -15, 15, 0],
                                scale: [1, 1.04, 1.02, 1],
                            }
                    }
                    transition={{
                        duration: 30,
                        repeat: Infinity,
                        ease: "easeInOut",
                    }}
                />
            </div>

            {/* Statistiques à gauche */}
            {leftStats.length > 0 && (
                <aside className="
                    fixed left-3 sm:left-6 lg:left-10
                    top-1/2 -translate-y-1/2
                    z-10
                    hidden md:flex
                    w-28 lg:w-36
                    flex-col gap-5
                ">
                    {leftStats.map((stat, index) => (
                        <StatisticCard
                            key={stat.label}
                            stat={stat}
                            index={index}
                            side="left"
                        />
                    ))}
                </aside>
            )}

            {/* Statistiques à droite */}
            {rightStats.length > 0 && (
                <aside className="
                    fixed right-3 sm:right-6 lg:right-10
                    top-1/2 -translate-y-1/2
                    z-10
                    hidden md:flex
                    w-28 lg:w-36
                    flex-col gap-5
                ">
                    {rightStats.map((stat, index) => (
                        <StatisticCard
                            key={stat.label}
                            stat={stat}
                            index={index}
                            side="right"
                        />
                    ))}
                </aside>
            )}

            {/* Contenu central */}
            <div className={`
                relative z-20
                w-full
                ${className}
            `}>
                {children}
            </div>

        </div>
    );
}
