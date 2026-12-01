import { ADMIN_PERMISSION_RESPONSE, VALIDATION_RESPONSES } from '../../constants/commands.js';
import { VALIDATION_FAILED_WARNING } from '../../constants/errors.js';
import { logger } from '../../utils/logger.js';
import { ValidationError } from '../../validators/command.js';

// Comandos administrativos já deferiram a resposta: a falha de permissão vira
// uma resposta efêmera, e o serviço só é chamado quando a validação passa. O
// `true` final indica que o caller pode seguir.
export async function replyWithAdminCheck(interaction, commandName, validate) {
  try {
    validate();

    return true;
  } catch (error) {
    if (!(error instanceof ValidationError)) {
      throw error;
    }

    logger.warn(
      { err: error, command: commandName, userId: interaction.user?.id },
      VALIDATION_FAILED_WARNING,
    );
    await interaction.editReply({
      content: VALIDATION_RESPONSES[error.code] ?? ADMIN_PERMISSION_RESPONSE,
    });

    return false;
  }
}
