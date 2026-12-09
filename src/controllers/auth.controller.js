const AuthService = require("../services/auth.service");
const HttpError = require("../errors/http.error");
const userDecorator = require("../decorators/user.decorator");

exports.login = async (req, res) => {
  try {
    const { user, token, expiresAt } = await AuthService.login(req.body);

    return res.status(200).json({
      data: {
        token,
        expiresAt,
        user: userDecorator(user),
        store: null,
      },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error("LOGIN_FAILED", error);
    return res.status(500).json({ message: "Login error" });
  }
};

exports.me = (req, res) => res.status(200).json({ data: userDecorator(req.user) });
