import { useState } from 'react';
import api, { errorMessage } from '@/api/axiosInstance';
import { useAuthStore } from '../../store/useAuthStore';
import { type loginData } from '@/types/types';

const validateEmail = (email: string) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};


export const useLogin = () => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { login } = useAuthStore();

  const loginUser = async (formData: loginData) => {
    setErrors({});
    const newErrors: Record<string, string> = {};

    if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return { success: false };
    }

    setLoading(true);
    try {
      const response = await api.post('/api/auth/signin', formData);
      login({
        jwt_token: response.data.access_token,
        user_id: response.data.user.id,
        name: response.data.user.full_name,
        email: response.data.user.email,
        is_superuser: response.data.user.is_superuser
      });
      return { success: true, data: response.data };
    } catch (error) {
      setErrors({ submit: await errorMessage(error, 'Login failed') });
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  return { loginUser, loading, errors };
};