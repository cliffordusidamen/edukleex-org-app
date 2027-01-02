import { Organisation, PaginationData, School } from "@/types";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { AlertCircleIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import SchoolsTable from "./schools-table";
import { useState } from "react";
import SchoolFormDialog from "./school-form-dialog";
import { usePage } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import { Pagination } from "@/components/pagination";
import { useTranslation } from "@/hooks/use-translation";

export default function OrganisationSchools({
    schools,
    countries,
}: {
    schools: PaginationData<School>
    countries: { id: number, name: string }[],
}) {
    const { t } = useTranslation();
    const organisation = usePage().props.organisation as Organisation;

    const [createSchoolDialogOpen, setCreateSchoolDialogOpen] = useState(false); 

    return (
        <>
            <Head title={t('Schools')} />

            {!schools.data.length && (
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <AlertCircleIcon size={20} />
                        </EmptyMedia>

                        <EmptyTitle>{t('No School Added Yet!')}</EmptyTitle>
                    </EmptyHeader>

                    <EmptyContent>
                        <Button onClick={() => setCreateSchoolDialogOpen(true)}>
                            <PlusIcon className="mr-2" />
                            {t('Add a school')}
                        </Button>
                    </EmptyContent>
                </Empty>
            )}

            {!!schools.data.length && (
                <div className="px-5 py-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-lg">{t('Schools')}</div>

                        <div className="mb-2 flex items-center justify-end">
                            <Button onClick={() => setCreateSchoolDialogOpen(true)}>
                                <PlusIcon className="mr-2" />
                                {t('Add a school')}
                            </Button>
                        </div>
                    </div>

                    <SchoolsTable
                        schools={schools.data}
                        countries={countries}
                        organisation={organisation}
                    />

                    <div className="mt-4">
                        <Pagination paginator={schools} itemLabel="school" />
                    </div>
                </div>
            )}


            {createSchoolDialogOpen && (
                <SchoolFormDialog
                    open={createSchoolDialogOpen}
                    organisation={organisation}
                    onOpenChange={setCreateSchoolDialogOpen}
                    countries={countries}
                />
            )}
        </>
    );
}