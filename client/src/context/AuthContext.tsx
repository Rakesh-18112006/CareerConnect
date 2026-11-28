import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { IStudentProfile, RGUKTCampus, EngineeringBranch, AcademicLevel, AcademicYear, AcademicSemester } from '@/types/shared';

interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  campus: RGUKTCampus;
  branch: EngineeringBranch;
  academicLevel: AcademicLevel;
  currentYear: AcademicYear;
  currentSemester: AcademicSemester;
  studentId?: string;
  skills?: string[];
  interests?: string[];
}

interface AuthContextType {
  student: IStudentProfile | null;
  token: string | null;
  isLoading: boolean;
  register: (data: RegisterData) => Promise<{ success: boolean; message: string; email?: string }>;
  verifyEmail: (email: string, otp: string) => Promise<{ success: boolean; message: string; token?: string; student?: IStudentProfile }>;
  login: (email: string, password: string) => Promise<{ success: boolean; requiresLoginOTP?: boolean; message: string; email?: string }>;
  verifyLoginOTP: (email: string, otp: string) => Promise<{ success: boolean; message: string; student?: IStudentProfile }>;
  requestOtpOnly: (email: string) => Promise<{ success: boolean; message: string; cooldownSeconds?: number }>;
  verifyOtpOnly: (email: string, otp: string) => Promise<{ success: boolean; message: string; student?: IStudentProfile }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string; cooldownSeconds?: number }>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  resendOTP: (email: string, type: 'email_verification' | 'login_otp' | 'otp_only_login' | 'password_reset') => Promise<{ success: boolean; message: string; cooldownSeconds?: number }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<IStudentProfile>) => Promise<{ success: boolean; message: string }>;
  deleteAccount: (password: string, confirmationText: string) => Promise<{ success: boolean; message: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [student, setStudent] = useState<IStudentProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('rgukt_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize and verify authentication state
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('rgukt_token');
      if (storedToken) {
        try {
          const res = await api.get('/students/me');
          if (res.data?.success && res.data.student) {
            setStudent(res.data.student);
          } else {
            // Invalid or expired token
            clearSession();
          }
        } catch (err) {
          clearSession();
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const clearSession = () => {
    localStorage.removeItem('rgukt_token');
    localStorage.removeItem('rgukt_student');
    setStudent(null);
    setToken(null);
  };

  const register = async (data: RegisterData) => {
    const res = await api.post('/auth/register', data);
    return res.data;
  };

  const verifyEmail = async (email: string, otp: string) => {
    const res = await api.post('/auth/verify-email', { email, otp });
    if (res.data?.success && res.data.token && res.data.student) {
      localStorage.setItem('rgukt_token', res.data.token);
      localStorage.setItem('rgukt_student', JSON.stringify(res.data.student));
      setToken(res.data.token);
      setStudent(res.data.student);
    }
    return res.data;
  };

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  };

  const verifyLoginOTP = async (email: string, otp: string) => {
    const res = await api.post('/auth/verify-login-otp', { email, otp });
    if (res.data?.success && res.data.token && res.data.student) {
      localStorage.setItem('rgukt_token', res.data.token);
      localStorage.setItem('rgukt_student', JSON.stringify(res.data.student));
      setToken(res.data.token);
      setStudent(res.data.student);
    }
    return res.data;
  };

  const requestOtpOnly = async (email: string) => {
    const res = await api.post('/auth/otp-only/request', { email });
    return res.data;
  };

  const verifyOtpOnly = async (email: string, otp: string) => {
    const res = await api.post('/auth/otp-only/verify', { email, otp });
    if (res.data?.success && res.data.token && res.data.student) {
      localStorage.setItem('rgukt_token', res.data.token);
      localStorage.setItem('rgukt_student', JSON.stringify(res.data.student));
      setToken(res.data.token);
      setStudent(res.data.student);
    }
    return res.data;
  };

  const forgotPassword = async (email: string) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  };

  const resetPassword = async (email: string, otp: string, newPassword: string) => {
    const res = await api.post('/auth/reset-password', { email, otp, newPassword });
    return res.data;
  };

  const resendOTP = async (
    email: string,
    type: 'email_verification' | 'login_otp' | 'otp_only_login' | 'password_reset'
  ) => {
    const res = await api.post('/auth/resend-otp', { email, type });
    return res.data;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch (e) {
      // Continue clearing local state regardless
    } finally {
      clearSession();
    }
  };

  const updateProfile = async (data: Partial<IStudentProfile>) => {
    const res = await api.put('/students/me', data);
    if (res.data?.success && res.data.student) {
      setStudent(res.data.student);
      localStorage.setItem('rgukt_student', JSON.stringify(res.data.student));
    }
    return res.data;
  };

  const deleteAccount = async (password: string, confirmationText: string) => {
    const res = await api.delete('/students/me', {
      data: { password, confirmationText },
    });
    if (res.data?.success) {
      clearSession();
    }
    return res.data;
  };

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const res = await api.get('/students/me');
      if (res.data?.success && res.data.student) {
        setStudent(res.data.student);
      }
    } catch (e) {
      console.error('Failed to refresh profile:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        student,
        token,
        isLoading,
        register,
        verifyEmail,
        login,
        verifyLoginOTP,
        requestOtpOnly,
        verifyOtpOnly,
        forgotPassword,
        resetPassword,
        resendOTP,
        logout,
        updateProfile,
        deleteAccount,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

