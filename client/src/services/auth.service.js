import { request } from '@/lib/http';
import { endpoints } from './endpoints';
export const authService = {
    register(payload) {
        return request({
            method: 'POST',
            url: endpoints.auth.register,
            data: payload,
        });
    },
    login(payload) {
        return request({
            method: 'POST',
            url: endpoints.auth.login,
            data: payload,
        });
    },
    logout() {
        return request({ method: 'POST', url: endpoints.auth.logout });
    },
    /** POST, not GET — see endpoints.auth.currentUser. */
    getCurrentUser() {
        return request({ method: 'POST', url: endpoints.auth.currentUser });
    },
    changePassword(payload) {
        return request({
            method: 'POST',
            url: endpoints.auth.changePassword,
            data: payload,
        });
    },
    verifyEmail(verificationToken) {
        return request({
            method: 'GET',
            url: endpoints.auth.verifyEmail(verificationToken),
        });
    },
    resendEmailVerification() {
        return request({
            method: 'POST',
            url: endpoints.auth.resendEmailVerification,
        });
    },
    forgotPassword(email) {
        return request({
            method: 'POST',
            url: endpoints.auth.forgotPassword,
            data: { email },
        });
    },
    resetPassword(resetToken, newPassword) {
        return request({
            method: 'POST',
            url: endpoints.auth.resetPassword(resetToken),
            data: { newPassword },
        });
    },
    /**
     * No backend route exists for this yet. Kept here so the Profile form has a
     * real seam to call; it will 404 until the endpoint is added.
     */
    updateProfile(payload) {
        return request({
            method: 'PATCH',
            url: endpoints.auth.updateProfile,
            data: payload,
        });
    },
};
