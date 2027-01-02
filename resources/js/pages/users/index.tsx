import { FlashDisplay } from "@/components/flash-default";
import UserAreaWithFlash from "@/components/layouts/user-area-with-flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/pagination";
import { useTranslation } from "@/hooks/use-translation";
import { Organisation, PaginationData, User } from "@/types";
import { router, usePage } from "@inertiajs/react";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import CreateOrganisationUserDialog from "./create-organisation-user-dialog";

export default function UsersIndex({
    users,
}: {
    users: PaginationData<User>
}) {
    const { t } = useTranslation();
    const authUser = usePage().props.auth?.user;
    const organisation = usePage().props.organisation as Organisation;

    const [createOrganisationUserDialogOpen, setCreateOrganisationUserDialogOpen] = useState(false);

    return (
        <UserAreaWithFlash title={t('Users')}>

            <div className="px-5 py-4">
                <div className="mb-2 flex items-center justify-end">
                    <Button onClick={() => setCreateOrganisationUserDialogOpen(true)}>
                        <PlusIcon className="mr-2" />
                        {t('Add User')}
                    </Button>
                </div>

                <Card className='p-0 overflow-hidden'>
                    <Table>
                        <TableHeader>
                            <TableRow className=''>
                                <TableHead className="">{t('Name')}</TableHead>
                                <TableHead>{t('Email')}</TableHead>
                                <TableHead className="text-center">{t('Status')}</TableHead>
                                <TableHead className="text-right">{t('Actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map(user => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">{user.full_name}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell className="text-center">
                                        {
                                            user.is_active
                                                ? <Badge variant="success">{t('Active')}</Badge>
                                                : <Badge variant="danger">{t('Inactive')}</Badge>
                                        }
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {authUser?.id != user.id && (
                                            <Button size="sm" onClick={() => {
                                                router.post(`/users/${user.id}/update-status`, {
                                                    is_active: !user.is_active,
                                                });
                                            }}>
                                                {t(user.is_active ? 'Deactivate' : 'Activate')}
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>

                <div className="mt-4">
                    <Pagination paginator={users} itemLabel="user" />
                </div>
            </div>

            {createOrganisationUserDialogOpen && (
                <CreateOrganisationUserDialog
                    open={createOrganisationUserDialogOpen}
                    organisation={organisation}
                    onOpenChange={setCreateOrganisationUserDialogOpen}
                />
            )}
        </UserAreaWithFlash>
    );
}

UsersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Users',
            href: '/users',
        },
    ],
};