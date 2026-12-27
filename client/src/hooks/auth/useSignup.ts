import { useState } from 'react';
import api, { errorMessage } from '@/api/axiosInstance';
import { type signupData } from '@/types/types';

const validateEmail = (email:string) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

const validatePassword = (password:string) => {
  return password && password.length >= 8;
};

const validateFullname = (fullname:string) => {
  return fullname && fullname.length >= 2;
};


export const useSignup = () => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const signup = async (formData:signupData) => {
    setErrors({});
    const newErrors:Record<string, string> = {};

    if (!validateFullname(formData.full_name)) {
      newErrors.full_name = 'Full name must be at least 2 characters';
    }
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return { success: false };
    }

    setLoading(true);
    try {
      const response = await api.post('/api/auth/signup', formData);
      return { success: true , data: response.data };
    } catch (error) {
      setErrors({ submit: await errorMessage(error, 'Signup failed') });
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  return { signup, loading, errors };
};