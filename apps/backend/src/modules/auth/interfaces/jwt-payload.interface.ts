export interface JwtPayload {
  sub: string;
  email: string;
  // Ajouté automatiquement par jsonwebtoken à la signature (timestamp en secondes).
  exp?: number;
  // Date d'émission (secondes), comparée à User.tokensValidAfter
  iat?: number;
}
