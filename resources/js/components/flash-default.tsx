import { AlertCircleIcon, CheckCircle2Icon, InfoIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { usePage } from "@inertiajs/react";
import { useEffect, useState } from "react";

type FlashData = {
    type?: string,
    message?: string,
}
export function FlashDisplay() {
    const { flash } = usePage();
    const message = (flash as FlashData)?.message;
    const type = (flash as FlashData)?.type;
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        if (!message?.length) {
            return;
        }

        setVisible(true);

        const timer = setTimeout(() => {
            setVisible(false);
        }, 5000);

        return () => clearTimeout(timer);
        // Run again for every new flash, even if the message text is the same.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flash]);

    if (!message?.length || !visible) {
        return null
    }

    return (
        <Alert>
            {!type?.length || type.toLocaleLowerCase() === 'info' && (
                <InfoIcon />
            )}

            {!!type?.length && type.toLocaleLowerCase() === 'success' && (
                <CheckCircle2Icon />
            )}

            {!!type?.length && (type.toLocaleLowerCase() === 'error' || type.toLocaleLowerCase() === 'danger') && (
                <AlertCircleIcon />
            )}

            <AlertTitle>{ message }</AlertTitle>
            <AlertDescription></AlertDescription>
        </Alert>
    )
}