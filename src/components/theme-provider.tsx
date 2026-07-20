"use client"
/* eslint-disable @typescript-eslint/no-explicit-any */

import * as React from "react"

export function ThemeProvider({
    children,
    ...props
}: any) {
    return <>{children}</>
}
