"use client";

import moment from "moment";
import { redirect } from "next/navigation";
import AppHeader from "@/core/component/app-header";
import DatePicker from "./date-picker";
import DesktopNote from "./desktop-note";

function formatDate(date: string): string {
    const day = moment(date);
    if (date === "today" || day.isSame(moment(), "day")) return "Today";
    return day.format(day.isSame(moment(), "year") ? "ddd D MMM" : "ddd D MMM YYYY");
}

export default function Header(props: any) {
    const calendar = <DatePicker date={props.date} label={formatDate(props.date)} onChange={date => redirect(`/play/${date}`)}/>;
    // a new player's first round on desktop has the note in the calendar's place (desktop-note.tsx)
    return <AppHeader info={props.info}>{props.newcomer ? <DesktopNote calendar={calendar}/> : calendar}</AppHeader>;
}
