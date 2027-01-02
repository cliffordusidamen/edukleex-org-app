import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Country, Organisation, School } from "@/types"
import { Link } from "@inertiajs/react";
import { EllipsisVerticalIcon, ExternalLinkIcon } from "lucide-react";
import { useState } from "react";
import { show } from "@/routes/schools";
import { useTranslation } from "@/hooks/use-translation";
import SchoolFormDialog from "./school-form-dialog";

const schoolPublicUrl = (school: School) =>
    `http://${school?.default_subdomain?.replace('www.', '') || '#'}`;

export default function SchoolsTable({ schools, countries, organisation }: {
    schools: School[],
    countries: Country[],
    organisation: Organisation, // Replace 'any' with the correct type if available
}) {
    const { t } = useTranslation();
    const [editSchoolDialogOpen, setEditSchoolDialogOpen] = useState(false); 
    const [editSchool, setEditSchool] = useState<School>();

    return (
        <>
            <Card className='p-0 overflow-hidden'>
                <Table>
                    <TableHeader>
                        <TableRow className=''>
                            <TableHead className="">{t('Name')}</TableHead>
                            <TableHead>{t('Type')}</TableHead>
                            <TableHead className='text-center'>{t('Default')}<br />{t('Domain')}</TableHead>
                            <TableHead className="text-right">{t('Actions')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {schools.map(school => (
                            <TableRow key={school.id}>
                                <TableCell className="font-medium">
                                    <div className="flex flex-row items-center justify-start gap-2">
                                        {!!school?.logo_url?.length && (
                                            <img src={school?.logo_url} alt='' className='h-8 bg-white border rounded' />
                                        )}
                                        <a
                                            href={show(school).url}
                                            className="hover:underline"
                                        >
                                            {school.name}
                                        </a>
                                    </div>
                                </TableCell>
                                <TableCell>{school?.country?.name}</TableCell>
                                <TableCell className='text-center'>
                                    <a
                                        href={`http://${school?.default_subdomain?.replace('www.', '') || '#'}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-500 hover:underline"
                                    >
                                        <ExternalLinkIcon className="inline-block mr-1" size={16} />
                                        {school.default_subdomain}
                                    </a>
                                </TableCell>
                                <TableCell className="text-right">

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline">
                                                <EllipsisVerticalIcon size={16} />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent className="w-56" align="end">
                                            <DropdownMenuItem asChild>
                                                <a
                                                    href={show(school).url}
                                                >
                                                    {t('View')}
                                                </a>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                                setEditSchool(school);
                                                setEditSchoolDialogOpen(true);
                                            }}>
                                                {t('Edit')}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </Card>



            {editSchoolDialogOpen && (
                <SchoolFormDialog
                    open={editSchoolDialogOpen}
                    organisation={organisation}
                    onOpenChange={setEditSchoolDialogOpen}
                    countries={countries}
                    school={editSchool}
                />
            )}

        </>
    );
}