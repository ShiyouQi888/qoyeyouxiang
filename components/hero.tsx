"use client";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Hero(props: {
  capsuleText: string;
  capsuleLink: string;
  title: string;
  subtitle: string;
  credits?: React.ReactNode;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
}) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <section className="relative overflow-hidden space-y-6 py-32 md:py-48 lg:py-52">
      {/* 动态背景层 */}
      <div className="absolute inset-0 -z-10">
        {/* 渐变背景 */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-950/20 dark:via-indigo-950/20 dark:to-purple-950/20" />
        
        {/* 动态光斑效果 */}
        <div 
          className="absolute w-96 h-96 rounded-full bg-gradient-to-r from-blue-400/30 to-purple-400/30 dark:from-blue-500/20 dark:to-purple-500/20 blur-3xl transition-all duration-1000 ease-out"
          style={{
            left: mousePosition.x - 192,
            top: mousePosition.y - 192,
          }}
        />
        
        {/* 静态装饰光斑 */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-gradient-to-r from-cyan-400/20 to-blue-400/20 dark:from-cyan-500/10 dark:to-blue-500/10 blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-gradient-to-r from-purple-400/20 to-pink-400/20 dark:from-purple-500/10 dark:to-pink-500/10 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        
        {/* 网格背景 */}
        <div 
          className="absolute inset-0 opacity-30 dark:opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(128, 128, 128, 0.1) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(128, 128, 128, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '14px 24px'
          }}
        />
      </div>

      <div className="container relative flex max-w-[64rem] flex-col items-center gap-4 text-center">
        <Link
          href={props.capsuleLink}
          className="group relative rounded-2xl bg-muted/80 backdrop-blur-sm px-4 py-1.5 text-sm font-medium border border-border/50 hover:bg-muted transition-all duration-300 hover:scale-105"
          target="_blank"
        >
          <span className="relative z-10">{props.capsuleText}</span>
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </Link>
        
        <h1 className="font-heading text-3xl sm:text-5xl lg:text-7xl bg-gradient-to-br from-foreground via-foreground to-foreground/80 bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-4 duration-1000">
          {props.title}
        </h1>
        
        <p className="max-w-[42rem] leading-normal text-muted-foreground sm:text-xl sm:leading-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-200">
          {props.subtitle}
        </p>
        
        <div className="flex gap-4 flex-wrap justify-center animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-400">
          <Link
            href={props.primaryCtaLink}
            className={cn(
              buttonVariants({ size: "lg" }),
              "relative overflow-hidden group hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl"
            )}
          >
            <span className="relative z-10">{props.primaryCtaText}</span>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </Link>

          <Link
            href={props.secondaryCtaLink}
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "relative overflow-hidden group hover:scale-105 transition-all duration-300 backdrop-blur-sm bg-background/80 hover:bg-background/90"
            )}
          >
            <span className="relative z-10">{props.secondaryCtaText}</span>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </Link>
        </div>

        {props.credits && (
          <p className="text-sm text-muted-foreground mt-4 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-600">
            {props.credits}
          </p>
        )}
      </div>
    </section>
  );
}
