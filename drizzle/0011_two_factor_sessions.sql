-- Sign-in now requires a one-time code. Sessions started with a password
-- alone end here, so everyone signs in once more with the second factor.
DELETE FROM "sessions";
