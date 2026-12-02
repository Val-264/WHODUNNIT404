import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { RevokedToken } from '../models/RevokedToken';
import { Player } from '../models/Player';

export const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies?.token; 

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized: No token provided' });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server configuration error: JWT_SECRET missing' })
    }

    // Verify that the sessions has not been closed via logout
    const isRevoked = await RevokedToken.exists({ token });
    if (isRevoked) {
      return res.status(401).json({ message: 'Unauthorized: Session has been closed' });
    }

    // Validate JWT signature and expiration 
    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Verify that the player is on DB 
    if (!decoded.id || !(await Player.exists({ _id: decoded.id}))) {
      return res.status(401).json({ message: 'Unauthorized: Player session invalid' });
    }
    req.user = decoded; 
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: 'Unauthorized: Session expired' });
    }
    return res.status(401).json({ message: 'Unauthorized: Invalid token' });
  }
};