import { describe, it, expect, vi, beforeEach} from 'vitest';
import { AuthController } from '../../src/controllers/auth.controllers';
import type { Request, Response, NextFunction } from 'express';
import { RegisterPlayerDTO } from '../../src/dtos/RegisterPlayerDto';
import { AuthService } from '../../src/services/auth.services';
import { LoginPlayerDTO } from '../../src/dtos/LoginPlayerDto';

describe ('AuthController testing', ()=> {
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach( ()=> {
        req = { body: {}, cookies: {}};
        res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            cookie: vi.fn().mockReturnThis(),
            clearCookie: vi.fn().mockReturnThis(),
        };
        next = vi.fn();
    });

    describe('registerPlayer test', ()=> {
        it('should return 201 and created player data when registration succeeds', async ()=> {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };
            const mockPlayer = {_id: '6b0ef2f40a266ac620077cdb', username: 'testUser', email: 'testUser@gmail.com'};

            vi.spyOn(RegisterPlayerDTO, 'create').mockReturnValue(req.body as any);
            vi.spyOn(AuthService, 'register').mockResolvedValue(mockPlayer as any);

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                message: 'Player successfully registered',
                data: mockPlayer,
            });

        });

        it('shoul return 409 when email already exists', async ()=> {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };

            vi.spyOn(RegisterPlayerDTO, 'create').mockReturnValue(req.body as any);
            vi.spyOn(AuthService, 'register').mockRejectedValue(new Error('EMAIL_ALREADY_EXISTS'));

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'The email is already registered' });
        });

        it('should return 409 when user name already exists', async ()=> {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };

            vi.spyOn(RegisterPlayerDTO, 'create').mockReturnValue(req.body as any);
            vi.spyOn(AuthService, 'register').mockRejectedValue(new Error('USER_ALREADY_EXISTS'));

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'User name already exists' });
        });

        it('should return 400 when all mandatory fields are misssing', async ()=> {
            req.body = {};
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation( ()=> {
                throw new Error('Missing fields');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({message: 'The following mandatory fields are missing: username, email, password, confirmPassword',});
        });

        it('should return 400 when username field is missing', async ()=> {
            req.body = {
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation( ()=> {
                throw new Error('Missing fields');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({message: 'The following mandatory fields are missing: username',});
        });

        it('should return 400 when email field is missing', async ()=> {
            req.body = {
                username: 'testUser',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation( ()=> {
                throw new Error('Missing fields');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({message: 'The following mandatory fields are missing: email',});
        });

        it('should return 400 when password is missing', async ()=> {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                confirmPassword: 'Password1234',
            };
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation( ()=> {
                throw new Error('Missing fields');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({message: 'The following mandatory fields are missing: password',});
        }); 

        it('should return 400 when confirmPassword field is missing', async ()=> {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
            };
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation( ()=> {
                throw new Error('Missing fields');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({message: 'The following mandatory fields are missing: confirmPassword',});
        });

        it('should return 400 when DTO throws validation error even with all fields present', async () => {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'DifferentPassword1234',
            };
            vi.spyOn(RegisterPlayerDTO, 'create').mockImplementation(() => {
                throw new Error('Password do not match');
            });

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Password do not match' });
        });

        it('should call next(error) on unexpected errors in registerPlayer', async () => {
            req.body = {
                username: 'testUser',
                email: 'testUser@gmail.com',
                password: 'Password1234',
                confirmPassword: 'Password1234',
            };
            const unexpectedError = new Error('Unexpected DB crash');
            vi.spyOn(RegisterPlayerDTO, 'create').mockReturnValue(req.body as any);
            vi.spyOn(AuthService, 'register').mockRejectedValue(unexpectedError);

            await AuthController.registerPlayer(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(unexpectedError);
        });
    });

    describe('login player test', ()=> {
        it('should return 400 when req.body is missing or not an object', async () => {
            req.body = undefined;

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Player credentials are required' });
        });

        it ('should reuturn 400 when all fields are missing', async ()=> {
            req.body = {};

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'The following mandatory fields are missing: identifier, password',});
        });

        it('should return 400 when identifier is missing', async ()=> {
            req.body = {
                password: 'Password1234' 
            };

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'The following mandatory fields are missing: identifier',});

        });

        it('should return 400 when password is missing', async ()=> {
            req.body = {
                identifier: 'testUser'
            };

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'The following mandatory fields are missing: password',});
        });

        it('should return 400 when LoginPlayerDTO returns a validation error', async () => {
            req.body = { identifier: '   ', password: 'Password1234' };
            vi.spyOn(LoginPlayerDTO, 'create').mockReturnValue(['Invalid credentials', undefined]);

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid credentials' });
        });

        it('should set httpOnly and return 200 when on valid login', async ()=> {
            req.body = {
                identifier: 'testUser',
                password: 'Password1234',  
            };
            vi.spyOn(LoginPlayerDTO, 'create').mockReturnValue([undefined, req.body as any]);
            vi.spyOn(AuthService, 'login').mockResolvedValue('signed.jwt.token');

            await AuthController.login(req as Request, res as Response, next);

            expect(res.cookie).toHaveBeenCalledWith(
                'token',
                'signed.jwt.token',
                expect.objectContaining({ httpOnly: true, sameSite: 'lax' })
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ message: 'Login successful' });
        });

        it('should return 401 when AuthServices throws INVALID_CREDENTIALS', async ()=> {
            req.body = {
                identifier: 'testUser',
                password: 'wrongPassword1234',  
            };
            vi.spyOn(LoginPlayerDTO, 'create').mockReturnValue([undefined, req.body as any]);
            vi.spyOn(AuthService, 'login').mockRejectedValue(new Error('INVALID_CREDENTIALS'));

            await AuthController.login(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid credentials' })
        });

        it('should call next(error) on unexpected errors in login', async () => {
            req.body = { identifier: 'testUser', password: 'Password1234' };
            const unexpectedError = new Error('Unexpected login error');
            vi.spyOn(LoginPlayerDTO, 'create').mockReturnValue([undefined, req.body as any]);
            vi.spyOn(AuthService, 'login').mockRejectedValue(unexpectedError);

            await AuthController.login(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(unexpectedError);
        });
    });

    describe('getProfile test', ()=> {
        it('should return 200 with req.user', async ()=> {
            req.user = {_id: '6b0ef2f40a266ac620077cdb', username: 'testUser'} as any;

            await AuthController.getProfile(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({success: true, user: req.user});
        });
    });

    describe('logout test', ()=> {
        it('should revoke token, clear cookie and return 200', async ()=> {
            req.cookies = {token: 'active.jwt.token'};
            vi.spyOn(AuthService, 'logout').mockResolvedValue(undefined);

            await AuthController.logout(req as Request, res as Response, next);

            expect(AuthService.logout).toHaveBeenCalledWith('active.jwt.token');
            expect(res.clearCookie).toHaveBeenCalledWith('token', expect.objectContaining({ httpOnly: true }))
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({success: true, message: 'Logged out succesfully'});

        });

        it('should clear cookie and return 200 even when no token cookie is present', async () => {
            req.cookies = {};
            const logoutSpy = vi.spyOn(AuthService, 'logout');

            await AuthController.logout(req as Request, res as Response, next);

            expect(logoutSpy).not.toHaveBeenCalled();
            expect(res.clearCookie).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should call next(error) on unexpected errors in logout', async () => {
            req.cookies = { token: 'active.jwt.token' };
            const unexpectedError = new Error('Unexpected logout error');
            vi.spyOn(AuthService, 'logout').mockRejectedValue(unexpectedError);

            await AuthController.logout(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(unexpectedError);
        });
    });
})

