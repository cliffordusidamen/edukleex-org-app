<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class OrganisationUserController extends Controller
{
    public function index()
    {
        $users = User::query()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (User $user) => $user->append('full_name'));
        return inertia('users/index', compact('users'));
    }

    private function _checkUserOrganisation(User $user)
    {
        if (empty($user->id) || $user->organisation_id != organisation('id')) {
            throw new \Exception(__('User not found'));
        }
    }

    public function updateStatus(Request $request, User $user)
    {
        
        $this->_checkUserOrganisation($user);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        try {
            $resp = $this->backOfficeService->updateUserStatus($user->id, $validated['is_active']);

            if (isset($resp['errors'])) {
                flashDanger(__('Failed to update user status. Please try again.'));

                return redirect()->route('users.index');
            }

            flashSuccess($validated['is_active'] ? __('User activated successfully.') : __('User deactivated successfully.'));
            
        } catch (\Exception $e) {
            flashDanger(__('Failed to update user status. Please try again.'));
        }

        return redirect()->route('users.index');
    }


    public function store(Request $request, User $user)
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'min:3', 'max:255'],
            'last_name' => ['required', 'string', 'min:3', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('organisation_users', 'email')
                    ->where('organisation_id', organisation('id')),
            ],
            'password' => [
                'nullable',
                'string',
                'min:8',
                'max:100',
                Rule::requiredIf(fn () => ! $request->boolean('auto_generate_password')),
            ],
            'auto_generate_password' => ['sometimes', 'boolean'],
        ]);

        $validated['auto_generate_password'] = $request->boolean('auto_generate_password');

        try {
            $resp = $this->backOfficeService->createUser($validated);
                
            if (isset($resp['errors'])) {
                flashDanger(__('Failed to add user. Please try again.'));
                return redirect()
                    ->route('users.index')
                    ->withErrors($resp['errors']);
            }

            flashSuccess(__('User added successfully.'));
            
        } catch (\Exception $e) {
            flashDanger(__('Failed to add user. Please try again.'));
        }

        return redirect()->route('users.index');
    }
}
