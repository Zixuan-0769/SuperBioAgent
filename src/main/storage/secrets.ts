import { safeStorage } from 'electron'
export interface Keyring {
  seal(value: string): Promise<string>
  open(ciphertext: string): Promise<string>
}
export const windowsKeyring: Keyring = {
  async seal(value) {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('密钥保护暂不可用')
    return (await safeStorage.encryptStringAsync(value)).toString('base64')
  },
  async open(value) {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('密钥保护暂不可用')
    return (await safeStorage.decryptStringAsync(Buffer.from(value, 'base64'))).result
  },
}
